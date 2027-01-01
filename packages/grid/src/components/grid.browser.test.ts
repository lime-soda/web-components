import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import axe from 'axe-core';
import { userEvent } from 'vite-plus/test/browser';
import { html, nothing } from 'lit';
import { customElement } from 'lit/decorators.js';
import '../index.js';
import '../layouts.js';
import { CellRendererElement } from './cell-renderer-element.js';
import type { Grid } from './grid.js';
import { FilterModule } from '../modules/filter/index.js';
import { SelectionModule } from '../modules/selection/index.js';
import { SortModule } from '../modules/sort/index.js';
import type { GridModule } from '../modules/types.js';
import type { ColumnDef } from '../columns/types.js';
import type { GridOptions } from '../controller/grid-controller.js';

interface Quote {
  id: string;
  instrument: string;
  price: number;
}

const columns: ColumnDef<Quote>[] = [
  { field: 'instrument', width: 200 },
  { field: 'price', width: 100, valueFormatter: ({ value }) => (value as number).toFixed(2) },
];

const quotes = (count: number): Quote[] =>
  Array.from({ length: count }, (_, i) => ({ id: `q${i}`, instrument: `INS${i}`, price: 100 + i }));

let host: HTMLDivElement | undefined;

/** Long enough for the observers to have reported. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 120));

/**
 * Waits for a condition, polling by frame.
 *
 * Mounting depends on ResizeObserver measuring the container, which guarantees no
 * frame count, so waiting a fixed number of frames is a race that a loaded CI box
 * loses.
 */
async function waitFor(
  condition: () => boolean,
  { timeout = 4000, description = 'condition' } = {},
): Promise<void> {
  const deadline = performance.now() + timeout;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error(`Timed out waiting for ${description}.`);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

/** The block that has a row, once the grid has scrolled there and drawn it. */
async function blockOf(grid: Grid<Quote>, rowId: string) {
  const find = () =>
    [...instances(grid)].find((each) => each.instance.rows.some((row) => row.rowId === rowId));
  await waitFor(() => find() !== undefined, { description: `the block of ${rowId}` });
  await settle();
  return find()!;
}

/** Mounts a grid at a fixed size so instance capacity is deterministic. */
async function mount(
  options: Partial<GridOptions<Quote>> = {},
  rows = quotes(25),
  { width = 700, height = 360 } = {},
): Promise<Grid<Quote>> {
  host = document.createElement('div');
  host.style.cssText = `width:${width}px;height:${height}px`;
  document.body.append(host);

  const grid = document.createElement('ls-grid') as Grid<Quote>;
  grid.gridOptions = { columns, rowHeight: 32, headerHeight: 40, instanceGap: 16, ...options };
  grid.rowData = rows;
  host.append(grid);

  await grid.updateComplete;
  // Settled means an instance has actually mounted, not merely that the layout
  // produced blocks — an empty grid would otherwise let tests pass vacuously.
  await waitFor(() => grid.shadowRoot?.querySelector('ls-grid-instance') !== null, {
    description: 'the first instance to mount',
  });
  await grid.updateComplete;
  return grid;
}

/** Every block the rows are laid out in, drawn or not. */
const blocks = (grid: Grid<Quote>) => grid.api.getLayout().instances;

const instances = (grid: Grid<Quote>) =>
  grid.shadowRoot?.querySelectorAll('ls-grid-instance') ?? [];

/**
 * A row's visible text. Each cell keeps its content in its own shadow root, so
 * reading `row.shadowRoot.textContent` returns nothing — the cells have no light
 * DOM. This walks one level further down.
 */
const rowText = (row: Element): string =>
  [...(row.shadowRoot?.querySelectorAll('ls-grid-cell') ?? [])]
    .map((cell) => cell.shadowRoot?.textContent ?? '')
    .join(' ');

const firstRow = (grid: Grid<Quote>): Element =>
  // Past the headings, which in the stack layout are an instance of their own.
  [...instances(grid)]
    .map((instance) => instance.shadowRoot!.querySelector('ls-grid-row'))
    .find((row) => row !== null)!;

afterEach(() => {
  host?.remove();
  host = undefined;
});

/**
 * What the grid does that no gesture reaches.
 *
 * How it lays out, what it draws, how focus moves and what a module contributes
 * to the surface are all driven through the interface in `Grid/Tests/*`. What is
 * left here needs a browser and has no user action behind it: that a value tick
 * never reaches the layout engine, that a repeated row shares one signal with
 * the row it copies, and the events and api calls an application makes.
 */
describe('<ls-grid>', () => {
  describe('a price tick', () => {
    it('repaints the cell without re-running the layout', async () => {
      const grid = await mount();
      const layoutBefore = grid.api.getLayout();
      const cell = firstRow(grid).shadowRoot!.querySelectorAll('ls-grid-cell')[1]!;

      grid.api.applyTransaction({ update: [{ id: 'q0', instrument: 'INS0', price: 999 }] });
      await cell.updateComplete;

      expect(cell.shadowRoot?.textContent).toContain('999.00');
      // Identical layout object: the tick never reached the engine.
      expect(grid.api.getLayout()).toBe(layoutBefore);
    });

    it('repaints a repeated row in every instance that shows it', async () => {
      // The layouts.md requirement. A parent with more children than fit is
      // repeated atop the continuation; both copies share a rowId and therefore a
      // signal, so one update must reach both.
      const parent: Quote = { id: 'p', instrument: 'GROUP', price: 0 };
      const children = Array.from({ length: 14 }, (_, i) => ({
        id: `c${i}`,
        instrument: `CHILD${i}`,
        price: i,
      }));

      const repeatModule: GridModule<Quote> = {
        id: 'repeat-parent',
        init: (ctx) =>
          ctx.addStage({
            id: 'repeat-parent',
            phase: 'expand',
            run: (rows) => {
              const head = rows[0];
              if (!head) return rows;
              return rows.map((row, index) =>
                index === 0 ? row : { ...row, repeatOnBreak: [head] },
              );
            },
          }),
      };

      const grid = await mount({ modules: [repeatModule] }, [parent, ...children]);

      const copies = [...instances(grid)].flatMap((instance) =>
        [...instance.shadowRoot!.querySelectorAll('ls-grid-row')].filter(
          (row) => (row as { row?: { rowId?: string } }).row?.rowId === 'p',
        ),
      );
      expect(copies.length).toBe(2);

      grid.api.applyTransaction({ update: [{ id: 'p', instrument: 'RENAMED', price: 0 }] });
      await Promise.all(
        copies.flatMap((row) =>
          [...row.shadowRoot!.querySelectorAll('ls-grid-cell')].map((cell) => cell.updateComplete),
        ),
      );

      for (const copy of copies) {
        expect(rowText(copy)).toContain('RENAMED');
      }
    });
  });

  describe('modules', () => {
    it('lets a module contribute a column', async () => {
      const module: GridModule<Quote> = {
        id: 'checkbox',
        provideColumns: () => [{ colId: 'select', headerName: '', width: 40 }],
      };

      const grid = await mount({ modules: [module] });

      expect(instances(grid)[0]!.shadowRoot!.querySelectorAll('ls-grid-header-cell')).toHaveLength(
        3,
      );
    });

    it('lets a module decorate a cell without owning it', async () => {
      const module: GridModule<Quote> = {
        id: 'decorator',
        cellDecorator: ({ column }) =>
          column.field === 'price' ? { classes: ['numeric'], prefix: html`<i>*</i>` } : null,
      };

      const grid = await mount({ modules: [module] });
      const cell = instances(grid)[0]!
        .shadowRoot!.querySelector('ls-grid-row')!
        .shadowRoot!.querySelectorAll('ls-grid-cell')[1]!;

      expect(cell.classList.contains('numeric')).toBe(true);
      expect(cell.shadowRoot?.textContent).toContain('*');
      // The cell still renders its own value: the module bracketed it, not replaced it.
      expect(cell.shadowRoot?.textContent).toContain('100.00');
    });

    it('repaints a header when module state changes', async () => {
      // Module state lives in plain fields, not signals. Without the registry
      // version a sort indicator would render once and then never update — the
      // grid would re-sort while its header still claimed nothing was sorted.
      let flag = false;
      const module: GridModule<Quote> = {
        id: 'toggler',
        headerDecorator: () => ({ attributes: { 'data-flag': String(flag) } }),
        init: (ctx) => {
          toggle = () => {
            flag = !flag;
            ctx.requestRender();
          };
        },
      };
      let toggle = (): void => {};

      const grid = await mount({ modules: [module] });
      const header = instances(grid)[0]!.shadowRoot!.querySelector('ls-grid-header-cell')!;
      expect(header.getAttribute('data-flag')).toBe('false');

      toggle();
      await header.updateComplete;

      expect(header.getAttribute('data-flag')).toBe('true');
    });

    it('puts the methods of a module on the api, under its id', async () => {
      const module: GridModule<Quote> = {
        id: 'counter',
        provideApi: () => ({ countRows: () => 42 }),
      };

      const grid = await mount({ modules: [module] });

      expect(
        (grid.api as unknown as { counter: { countRows(): number } }).counter.countRows(),
      ).toBe(42);
    });
  });

  describe('api and events', () => {
    it('fires ls-grid-ready with the api', async () => {
      const listener = vi.fn();
      host = document.createElement('div');
      host.style.cssText = 'width:700px;height:360px';
      document.body.append(host);

      const grid = document.createElement('ls-grid') as Grid<Quote>;
      grid.addEventListener('ls-grid-ready', listener);
      grid.gridOptions = { columns };
      host.append(grid);
      await grid.updateComplete;

      expect(listener).toHaveBeenCalledOnce();
      expect(listener.mock.calls[0]![0].detail.api).toBe(grid.api);
    });

    it('adds rows through the api and reflows', async () => {
      const grid = await mount({}, quotes(20));
      expect(blocks(grid)).toHaveLength(2);

      grid.api.applyTransaction({ add: [{ id: 'new', instrument: 'NEW', price: 1 }] });
      await grid.updateComplete;

      expect(blocks(grid)).toHaveLength(3);
    });

    it('carries on when it is moved to another place in the page', async () => {
      const grid = await mount({}, quotes(20));
      const api = grid.api;
      api.applyTransaction({ add: [{ id: 'new', instrument: 'NEW', price: 1 }] });

      const elsewhere = document.createElement('div');
      elsewhere.style.cssText = 'width:800px;height:400px';
      host!.append(elsewhere);
      elsewhere.append(grid);
      await grid.updateComplete;

      expect(grid.api).toBe(api);
      expect(api.getRow('new')).toBeDefined();

      api.applyTransaction({ update: [{ id: 'q0', instrument: 'INS0', price: 999 }] });
      await waitFor(() => rowText(firstRow(grid)).includes('999.00'), {
        description: 'an update to reach the moved grid',
      });

      // Still measured: a taller box holds more rows in each instance.
      const before = blocks(grid).length;
      elsewhere.style.height = '1200px';
      await waitFor(() => blocks(grid).length < before, { description: 'a new layout' });
    });

    it.each(['flow', 'stack'] as const)(
      'carries on when it is taken out of the page and put back: %s',
      async (layout) => {
        const calls: string[] = [];
        const grid = await mount(
          {
            layout,
            columns: [{ ...columns[0]!, initialSort: 'desc' }, columns[1]!],
            modules: [
              new SortModule<Quote>(),
              new SelectionModule<Quote>(),
              { id: 'mine', init: () => calls.push('init'), destroy: () => calls.push('destroy') },
            ],
          },
          quotes(400),
        );
        const { api } = grid;
        const scroller = grid.shadowRoot!.querySelector('.scroller') as HTMLElement;
        const home = grid.parentElement!;
        api.sort.setModel([{ colId: 'price', direction: 'asc' }]);
        api.selection.setSelected(['q2', 'q399'], true);
        // The grid knows where it is once told, which a busy browser is slow to do.
        const told = new Promise((done) =>
          scroller.addEventListener('scroll', done, { once: true }),
        );
        scroller.scrollTo(900, 900);
        await told;
        await settle();
        const scrolled = [scroller.scrollLeft, scroller.scrollTop];

        grid.remove();
        await settle();
        expect(calls).toEqual(['init', 'destroy']);
        api.applyTransaction({ remove: ['q399'] });

        home.append(grid);
        await settle();

        expect(calls).toEqual(['init', 'destroy', 'init']);
        expect(grid.api).toBe(api);
        expect(api.sort.getModel()).toEqual([{ colId: 'price', direction: 'asc' }]);
        expect(api.selection.getRowIds()).toEqual(['q2']);
        expect([scroller.scrollLeft, scroller.scrollTop]).toEqual(scrolled);

        // Drawn from the feed again, and measured again.
        api.applyTransaction({ update: [{ id: 'q0', instrument: 'INS0', price: 999 }] });
        scroller.scrollTo(0, 0);
        api.sort.setModel([{ colId: 'price', direction: 'desc' }]);
        await waitFor(() => rowText(firstRow(grid)).includes('999.00'), {
          description: 'an update to reach the grid',
        });
        const { height } = grid.controller!.pipeline.viewport;
        home.style.height = '500px';
        await waitFor(() => grid.controller!.pipeline.viewport.height > height, {
          description: 'the new height',
        });
      },
    );

    it('draws when its options and rows come after it is in the page', async () => {
      host = document.createElement('div');
      host.style.cssText = 'width:700px;height:360px';
      document.body.append(host);
      const grid = document.createElement('ls-grid') as Grid<Quote>;
      host.append(grid);
      await grid.updateComplete;
      grid.rowData = quotes(5);
      await grid.updateComplete;

      grid.gridOptions = { columns };

      await waitFor(() => instances(grid).length > 0, { description: 'an instance' });
      await settle();
      expect(rowText(firstRow(grid))).toContain('INS0');
    });

    it('stays where it was scrolled to while a feed reorders the rows', async () => {
      const data = quotes(400).map((quote, i) => ({ ...quote, price: i }));
      const grid = await mount(
        {
          layout: 'stack',
          columns: [columns[0]!, { ...columns[1]!, initialSort: 'asc' }],
          modules: [new SortModule<Quote>()],
        },
        data,
      );
      const scroller = grid.shadowRoot!.querySelector('.scroller') as HTMLElement;
      scroller.scrollTo(0, 900);
      await settle();

      // The rows at the top of the view go down a few places, still in view.
      const top = Math.floor(900 / grid.controller!.pipeline.viewport.rowHeight);
      grid.api.applyTransaction({
        update: data.slice(top, top + 3).map((quote) => ({ ...quote, price: quote.price + 6.5 })),
      });
      await settle();

      expect(scroller.scrollTop).toBe(900);
    });

    it('draws only the blocks near the view, however far it is scrolled', async () => {
      const grid = await mount({}, quotes(20_000));
      const scroller = grid.shadowRoot!.querySelector('.scroller') as HTMLElement;
      const view = scroller.getBoundingClientRect();
      const width = scroller.scrollWidth;
      expect(blocks(grid)).toHaveLength(2000);
      expect(width).toBe(grid.api.getLayout().totalWidth);

      for (const share of [0.3, 0.5, 1, 0]) {
        scroller.scrollTo((width - view.width) * share, 0);
        const places = () => [...instances(grid)].map((block) => block.getBoundingClientRect());
        await waitFor(
          () => places().some(({ left, right }) => left < view.right && right > view.left),
          {
            description: 'a block to be drawn in the view',
          },
        );
        await settle();

        const drawn = places();
        expect(drawn.length).toBeLessThan(15);
        // No gap at either side of the view: a block, or the space between two.
        expect(Math.min(...drawn.map(({ left }) => left))).toBeLessThanOrEqual(view.left);
        expect(Math.max(...drawn.map(({ right }) => right))).toBeGreaterThanOrEqual(view.right);
        expect(scroller.scrollWidth).toBe(width);
      }
    });

    it('scrolls to a row a long way off, whatever the border', async () => {
      const grid = await mount({}, quotes(20_000));
      grid.style.setProperty('--grid-instance-border', '5px solid red');
      const view = grid.getBoundingClientRect();

      for (const id of ['q19000', 'q5000']) {
        grid.api.scrollToRow(id);

        const block = await blockOf(grid, id);
        expect(block.getBoundingClientRect().left).toBeCloseTo(view.left, 0);
      }
    });

    it('fits its rows into a block exactly', async () => {
      // 360px, less a 40px heading, is ten rows of 32px with nothing over.
      const grid = await mount({}, quotes(10));
      const scroller = grid.shadowRoot!.querySelector('.scroller')!;

      expect(blocks(grid)).toHaveLength(1);
      expect(scroller.scrollHeight).toBe(scroller.clientHeight);
      const rows = [...instances(grid)[0]!.shadowRoot!.querySelectorAll('ls-grid-row')];
      expect(rows[9]!.getBoundingClientRect().bottom).toBe(scroller.getBoundingClientRect().bottom);
    });

    it('ends a block at its last row', async () => {
      const grid = await mount({}, quotes(13));
      const heights = [...instances(grid)].map((block) => block.getBoundingClientRect().height);

      expect(heights).toEqual([360, 40 + 3 * 32]);
    });

    it('reads from right to left', async () => {
      const grid = await mount({}, quotes(2000));
      grid.dir = 'rtl';
      await settle();
      const view = grid.getBoundingClientRect();

      grid.api.scrollToRow('q1000');

      const block = await blockOf(grid, 'q1000');
      expect(block.getBoundingClientRect().right).toBeCloseTo(view.right, 0);
    });

    it('changes its sizes with the options, and has some of its own', async () => {
      const grid = await mount({}, quotes(20));
      const sizes = () => {
        const { height } = firstRow(grid).getBoundingClientRect();
        const [first, second] = blocks(grid);
        return [height, second!.offset - first!.offset - first!.width];
      };
      expect(sizes()).toEqual([32, 16]);

      grid.gridOptions = { ...grid.gridOptions!, rowHeight: 24, instanceGap: 4 };
      await settle();
      expect(sizes()).toEqual([24, 4]);

      grid.gridOptions = { columns, rowHeight: undefined, instanceGap: undefined } as never;
      await settle();
      expect(sizes()).toEqual([24, 8]);
    });

    it('stays where it is in the stack layout when a setting changes', async () => {
      const grid = await mount({ layout: 'stack' }, quotes(400));
      const scroller = grid.shadowRoot!.querySelector('.scroller') as HTMLElement;
      scroller.scrollTo(0, 6400);
      await settle();

      grid.gridOptions = { ...grid.gridOptions!, ariaLabel: 'Quotes' };
      await settle();

      expect(scroller.scrollTop).toBe(6400);
      const { rows } = blocks(grid)[0]!;
      expect(rows.some((row) => row.rowId === 'q200')).toBe(true);
    });

    it('scrolls the instance holding a row into view', async () => {
      const grid = await mount({}, quotes(400));
      const scroller = grid.shadowRoot!.querySelector('.scroller') as HTMLElement;

      grid.api.scrollToRow('q200');

      expect(scroller.scrollLeft).toBeGreaterThan(0);
    });
  });
});

describe('with no rows to show', () => {
  const message = (grid: Grid<Quote>) => grid.shadowRoot!.querySelector('.empty');
  const headings = (grid: Grid<Quote>) =>
    [...instances(grid)].flatMap((instance) => [
      ...instance.shadowRoot!.querySelectorAll('ls-grid-header-cell'),
    ]);

  it.each(['flow', 'stack'] as const)('keeps the headings and says so: %s', async (layout) => {
    const grid = await mount({ layout, modules: [new FilterModule<Quote>()] });
    expect(message(grid)).toBeNull();

    grid.api.setOption('filter', () => false);
    await settle();

    expect(headings(grid)).toHaveLength(2);
    expect(message(grid)!.textContent).toContain('No rows to show');
    const results = await axe.run(grid, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((violation) => violation.id)).toEqual([]);

    grid.api.setOption('filter', null);
    await settle();

    expect(message(grid)).toBeNull();
    expect(rowText(firstRow(grid))).toContain('INS0');
  });

  it('shows what the application puts there instead, and lets it be used', async () => {
    const grid = await mount({}, []);
    let clicks = 0;
    const clear = document.createElement('button');
    clear.slot = 'empty';
    clear.textContent = 'Clear the filter';
    clear.addEventListener('click', () => (clicks += 1));
    grid.append(clear);

    await userEvent.click(clear);

    expect(clicks).toBe(1);
  });

  it('says nothing before any rows are given, as they may be on their way', async () => {
    host = document.createElement('div');
    host.style.cssText = 'width:700px;height:360px';
    document.body.append(host);
    const grid = document.createElement('ls-grid') as Grid<Quote>;
    grid.gridOptions = { columns };
    host.append(grid);
    await settle();
    expect(headings(grid)).toHaveLength(2);
    expect(message(grid)).toBeNull();

    grid.api.setRowData([]);
    await settle();
    expect(message(grid)).not.toBeNull();
  });
});

/** A renderer that reads its value from context rather than from props. */
@customElement('test-price-tag')
export class TestPriceTag extends CellRendererElement<Quote, number> {
  override render(): unknown {
    return this.value === undefined ? nothing : html`<span>${this.value}</span>`;
  }
}
