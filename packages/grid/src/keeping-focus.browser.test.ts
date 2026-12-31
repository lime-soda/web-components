import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import type { Grid } from './components/grid.js';
import type { GridOptions } from './controller/grid-controller.js';
import './layouts.js';
import { FilterModule } from './modules/filter/index.js';
import { SelectionModule } from './modules/selection/index.js';
import { SortModule } from './modules/sort/index.js';
import { TreeModule } from './modules/tree/index.js';

/**
 * That the keyboard keeps working when the focused cell is not on the page.
 *
 * Only the cells near the viewport are, and scrolling, sorting, filtering and a
 * live feed all take the focused one away. The browser then gives focus to the
 * page, where no key reaches the grid, so these press real keys and ask the
 * browser what has focus.
 */

interface Quote {
  id: string;
  name: string;
  price: number;
  group?: string;
}

const quotes = (count: number): Quote[] =>
  Array.from({ length: count }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, price: i }));

let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => host.remove());

const frames = async (count = 10) => {
  for (let i = 0; i < count; i += 1) await new Promise((done) => requestAnimationFrame(done));
};

const mount = async (options: Partial<GridOptions<Quote>>, data = quotes(200)) => {
  host.innerHTML = '<button>Before</button>';
  const grid = document.createElement('ls-grid') as Grid<Quote>;
  grid.style.cssText = 'display:block;width:700px;height:264px';
  grid.gridOptions = {
    columns: [
      { field: 'name', width: 120 },
      { field: 'price', width: 80 },
    ],
    rowHeight: 24,
    headerHeight: 24,
    ...options,
  };
  grid.rowData = data;
  host.append(grid);
  await frames();
  return grid;
};

const all = (root: ParentNode, selector: string): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? all(element.shadowRoot, selector) : []),
  ]);

const textOf = (element: Element) => element.shadowRoot?.textContent?.trim();
const scrollerOf = (grid: Grid<Quote>) => all(grid.shadowRoot!, '.scroller')[0]!;
const cell = (grid: Grid<Quote>, text: string) =>
  all(grid.shadowRoot!, 'ls-grid-cell').find((candidate) => textOf(candidate) === text);

/** The text of the cell that has the browser's focus, or what has it instead. */
const focused = () => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active?.localName.startsWith('ls-grid-') ? textOf(active) : active?.localName;
};

const press = async (keys: string) => {
  await userEvent.keyboard(keys);
  await frames();
};

const focusOn = async (grid: Grid<Quote>, text: string) => {
  await userEvent.click(cell(grid, text)!);
  expect(focused()).toBe(text);
};

/** Whether a cell can be seen, and is not behind the headings or a pinned one. */
const isInView = (grid: Grid<Quote>, text: string) => {
  const found = cell(grid, text)?.getBoundingClientRect();
  const view = scrollerOf(grid).getBoundingClientRect();
  return (
    found !== undefined &&
    found.top >= view.top - 1 &&
    found.bottom <= view.bottom + 1 &&
    found.left >= view.left - 1 &&
    found.right <= view.right + 1
  );
};

const layouts = ['flow', 'stack'] as const;

describe.each(layouts)('in the %s layout', (layout) => {
  it('is entered with one press of Tab', async () => {
    // Firefox makes anything that scrolls a tab stop, unless it is told not to.
    const grid = await mount({ layout });
    host.querySelector('button')!.focus();

    await press('{Tab}');

    expect(focused()).toBe('Row 0');
    expect(isInView(grid, 'Row 0')).toBe(true);
  });

  it('is left with one press of Shift-Tab from its first heading', async () => {
    const grid = await mount({ layout });
    // Safari leaves buttons out of the Tab order, unless its user changes that.
    const field = document.createElement('input');
    grid.before(field);
    await focusOn(grid, 'Row 0');
    await press('{ArrowUp}');
    expect(focused()).not.toBe('Row 0');

    await press('{Shift>}{Tab}{/Shift}');

    expect(document.activeElement).toBe(field);
    expect(scrollerOf(grid).hasAttribute('tabindex')).toBe(false);

    await press('{Tab}');
    expect(focused()).not.toBe('div');
    expect(document.activeElement).toBe(grid);
  });

  it('is entered where the reader has scrolled to', async () => {
    const grid = await mount({ layout });
    host.querySelector('button')!.focus();
    const scroller = scrollerOf(grid);
    // Not a whole number of rows or blocks, so that something is cut off.
    scroller.scrollTo({ left: 1290, top: 1290, behavior: 'instant' });
    await frames();
    const { scrollLeft, scrollTop } = scroller;
    expect(scrollLeft + scrollTop).toBeGreaterThan(1200);

    await press('{Tab}');

    expect(focused()).toMatch(/^Row /);
    expect(isInView(grid, focused()!)).toBe(true);
    // It was in view already, so nothing moved.
    expect([scroller.scrollLeft, scroller.scrollTop]).toEqual([scrollLeft, scrollTop]);
  });

  it('goes to the last row and back to the first', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 2');

    await press('{Control>}{End}{/Control}');
    expect(focused()).toBe('Row 199');
    expect(isInView(grid, 'Row 199')).toBe(true);

    await press('{Control>}{Home}{/Control}');
    expect(focused()).toBe('Row 0');
    expect(isInView(grid, 'Row 0')).toBe(true);
  });

  it('goes down a page at a time and back up', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 0');

    for (let i = 0; i < 5; i += 1) await press('{PageDown}');
    const reached = focused()!;
    expect(Number(reached.replace('Row ', ''))).toBeGreaterThanOrEqual(40);
    expect(isInView(grid, reached)).toBe(true);

    for (let i = 0; i < 5; i += 1) await press('{PageUp}');
    expect(focused()).toBe('Row 0');
  });

  it('carries on from the cell that was scrolled out of view, without a jump back', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 2');
    const scroller = scrollerOf(grid);
    const far = layout === 'flow' ? { left: 2500 } : { top: 2500 };

    scroller.scrollTo(far);
    await frames();
    expect(cell(grid, 'Row 2')).toBeUndefined();
    expect(Math.max(scroller.scrollLeft, scroller.scrollTop)).toBe(2500);

    await press('{ArrowDown}');
    expect(focused()).toBe('Row 3');
    expect(isInView(grid, 'Row 3')).toBe(true);
  });

  it('does not stop the reader scrolling past the focused cell', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 2');
    const scroller = scrollerOf(grid);
    const to = async (offset: number) => {
      scroller.scrollTo(layout === 'flow' ? { left: offset } : { top: offset });
      await frames();
    };

    await to(2500);
    // Drawn again, as it is near, but not in view.
    await to(layout === 'flow' ? 400 : 100);

    expect(focused()).toBe('Row 2');
    expect(Math.max(scroller.scrollLeft, scroller.scrollTop)).toBe(layout === 'flow' ? 400 : 100);
  });

  it('goes to the next row when the focused one is removed', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 2');

    grid.api.applyTransaction({ remove: ['r2'] });
    await frames();
    expect(focused()).toBe('Row 3');

    await press('{ArrowDown}');
    expect(focused()).toBe('Row 4');
  });

  it('goes to the last row when the focused one was, and to the headings when none are left', async () => {
    const grid = await mount({ layout }, quotes(3));
    await focusOn(grid, 'Row 2');

    grid.api.applyTransaction({ remove: ['r2'] });
    await frames();
    expect(focused()).toBe('Row 1');

    grid.api.setRowData([]);
    await frames();
    expect(focused()).toBe('Name');
  });

  it('follows a row that sorting moves', async () => {
    const grid = await mount({ layout, modules: [new SortModule<Quote>()] });
    await focusOn(grid, 'Row 2');

    grid.api.sort.setModel([{ colId: 'price', direction: 'desc' }]);
    await frames();
    await press('{ArrowUp}');

    expect(focused()).toBe('Row 3');
    expect(isInView(grid, 'Row 3')).toBe(true);
  });

  it('can still be tabbed into and out of after its focused row has gone', async () => {
    const grid = await mount({ layout, modules: [new FilterModule<Quote>()] });
    await focusOn(grid, 'Row 2');
    host.querySelector('button')!.focus();
    grid.api.setOption('filter', (quote) => quote.price > 50);
    await frames();
    expect(focused()).toBe('button');

    await press('{Tab}');
    expect(focused()).toMatch(/^Row \d+$/);
    await press('{Shift>}{Tab}{/Shift}');
    expect(focused()).toMatch(/^(Row \d+|\d+|Price)$/);
  });

  it('is entered at the headings when a filter leaves no rows', async () => {
    const grid = await mount({ layout, modules: [new FilterModule<Quote>()] });
    grid.api.setOption('filter', () => false);
    await frames();

    host.querySelector('button')!.focus();
    await press('{Tab}');

    expect(focused()).toBe('Name');
  });

  it('leaves focus alone when a cell goes that did not have it', async () => {
    const grid = await mount({ layout });
    await focusOn(grid, 'Row 2');
    host.querySelector('button')!.focus();

    grid.api.applyTransaction({ remove: ['r2'] });
    await frames();

    expect(focused()).toBe('button');
    expect(grid.hasAttribute('tabindex')).toBe(false);
  });

  it.each(['{Enter}', ' '])('sorts from a focused heading: %s', async (key) => {
    const grid = await mount({ layout, modules: [new SortModule<Quote>()] });
    await focusOn(grid, 'Row 0');
    await press('{ArrowUp}');
    expect(focused()).toBe('Name');

    await press(key);
    expect(grid.api.sort.getModel()).toEqual([{ colId: 'name', direction: 'asc' }]);
    await press(`{Shift>}${key}{/Shift}`);
    expect(grid.api.sort.getModel()).toEqual([{ colId: 'name', direction: 'desc' }]);
    expect(focused()).toBe('Name');
  });

  it('selects every row, and then none, from the heading of the checkboxes', async () => {
    const grid = await mount({ layout, modules: [new SelectionModule<Quote>()] }, quotes(5));
    await focusOn(grid, 'Row 0');
    await press('{ArrowLeft}{ArrowUp}');

    await press(' ');
    expect(grid.api.selection.getCount()).toBe(5);
    await press('{Enter}');
    expect(grid.api.selection.getCount()).toBe(0);
  });
});

describe('scrollToRow in the stack layout', () => {
  it('brings a row into view that was not drawn, going down and up', async () => {
    const grid = await mount({ layout: 'stack' });

    for (const row of ['150', '20', '12']) {
      grid.api.scrollToRow(`r${row}`);
      await frames();
      expect(isInView(grid, `Row ${row}`)).toBe(true);
    }
  });

  it('stays where it is when the row is in view already', async () => {
    const grid = await mount({ layout: 'stack' });
    grid.api.scrollToRow('r3');
    await frames();
    expect(scrollerOf(grid).scrollTop).toBe(0);
  });

  it('reaches a row added a moment before', async () => {
    const grid = await mount({ layout: 'stack' });
    grid.api.applyTransaction({ add: [{ id: 'new', name: 'New', price: 0 }] });
    grid.api.scrollToRow('new');
    await frames();
    expect(isInView(grid, 'New')).toBe(true);
  });

  it('keeps clear of the heading pinned over it', async () => {
    const data = ['a', 'b'].flatMap((group) => [
      { id: group, name: `Group ${group}`, price: 0 },
      ...quotes(60).map((quote) => ({
        ...quote,
        id: `${group}-${quote.id}`,
        name: `${group} ${quote.name}`,
        group,
      })),
    ]);
    const grid = await mount(
      {
        layout: 'stack',
        modules: [new TreeModule<Quote>()],
        tree: { getParentId: (row) => row.group, defaultExpanded: true },
      },
      data,
    );
    scrollerOf(grid).scrollTop = 2500;
    await frames();

    grid.api.scrollToRow('a-r30');
    await frames();

    const row = cell(grid, 'a Row 30')!.getBoundingClientRect();
    const band = all(grid.shadowRoot!, '.stack-sticky')[0]!.getBoundingClientRect();
    expect(row.top).toBeGreaterThanOrEqual(band.bottom - 1);
  });
});

it('steps over a repeated heading when moving into the next block', async () => {
  const data = [
    { id: 'g', name: 'Group', price: 0 },
    ...quotes(30).map((quote) => ({ ...quote, group: 'g' })),
  ];
  const grid = await mount(
    {
      modules: [new TreeModule<Quote>()],
      tree: { getParentId: (row) => row.group, defaultExpanded: true },
    },
    data,
  );
  await focusOn(grid, 'Group');

  await press('{PageDown}');

  expect(focused()).toBe('Row 9');
});

it('stays focused when changing layout', async () => {
  const grid = await mount({});
  await focusOn(grid, 'Row 25');

  grid.gridOptions = { ...grid.gridOptions!, layout: 'stack' };
  await frames();
  await press('{ArrowDown}');

  expect(focused()).toBe('Row 26');
  expect(isInView(grid, 'Row 26')).toBe(true);
});
