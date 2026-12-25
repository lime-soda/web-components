import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../index.js';
import '../layouts.js';
import type { ColumnDef } from '../columns/types.js';
import type { GridOptions } from '../controller/grid-controller.js';
import type { Grid } from '../components/grid.js';
import { TreeModule } from '../modules/tree/index.js';
import { SortModule } from '../modules/sort/index.js';
import { SelectionModule } from '../modules/selection/index.js';

/**
 * Waits for a condition, polling by frame.
 *
 * Mounting depends on ResizeObserver measuring the container and then an
 * IntersectionObserver reporting which instances are near the viewport. Both are
 * delivered asynchronously and neither guarantees a frame count, so waiting a
 * fixed number of frames is a race that a loaded CI box loses.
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

/**
 * Proves the theme reaches rendered pixels.
 *
 * Token-level tests confirm the mapping; these confirm that the resulting
 * custom properties actually inherit through every shadow root and win over the
 * component defaults, including for markup a module contributed.
 */

interface Row {
  id: string;
  parentId: string | null;
  name: string;
  price: number;
}

const columns: ColumnDef<Row>[] = [
  { field: 'name', width: 200 },
  { field: 'price', width: 100 },
];

const data: Row[] = [
  { id: 'g', parentId: null, name: 'Group', price: 0 },
  { id: 'g-a', parentId: 'g', name: 'A', price: 1 },
  { id: 'g-b', parentId: 'g', name: 'B', price: 2 },
];

let host: HTMLDivElement | undefined;

async function mount(overrides: Partial<GridOptions<Row>> = {}, style = ''): Promise<Grid<Row>> {
  host = document.createElement('div');
  host.style.cssText = 'width:800px;height:400px';
  document.body.append(host);

  const grid = document.createElement('ls-grid') as Grid<Row>;
  grid.style.cssText = style;
  grid.gridOptions = {
    columns,
    modules: [
      new TreeModule<Row>({ getParentId: (d) => d.parentId, defaultExpanded: true }),
      new SortModule<Row>(),
      new SelectionModule<Row>({ mode: 'multi' }),
    ],
    ...overrides,
  };
  grid.rowData = data;
  host.append(grid);

  await grid.updateComplete;
  // Settled means an instance has actually mounted, not merely that the layout
  // produced slots — an empty grid would otherwise let tests pass vacuously.
  await waitFor(() => grid.shadowRoot?.querySelector('ls-grid-instance') !== null, {
    description: 'the first instance to mount',
  });
  await grid.updateComplete;
  return grid;
}

const instance = (grid: Grid<Row>) => grid.shadowRoot!.querySelector('ls-grid-instance')!;
const rows = (grid: Grid<Row>) => [...instance(grid).shadowRoot!.querySelectorAll('ls-grid-row')];
const cellsOf = (row: Element) => [...row.shadowRoot!.querySelectorAll('ls-grid-cell')];

/**
 * A cell by column id rather than position. The selection module prepends its
 * checkbox column, so an index would depend on which modules are installed.
 */
const cellFor = (row: Element, colId: string) =>
  cellsOf(row).find(
    (cell) => (cell as unknown as { column?: { colId: string } }).column?.colId === colId,
  )!;

const headerFor = (grid: Grid<Row>, colId: string) =>
  [...instance(grid).shadowRoot!.querySelectorAll('ls-grid-header-cell')].find(
    (header) => (header as unknown as { column?: { colId: string } }).column?.colId === colId,
  )!;
const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

afterEach(() => {
  host?.remove();
  host = undefined;
});

/**
 * The design system's rule, checked on what actually rendered.
 *
 * Not a picture and not an interaction: an inline declaration looks identical
 * to a themed one until someone tries to override it, at which point nothing
 * they write has any effect. Chromatic cannot see the difference, and node has
 * no DOM to look at, so it is a unit test that needs a browser.
 */
describe('what the grid must never put in a style attribute', () => {
  it('leaves cells with no style attribute of their own', async () => {
    const grid = await mount();

    for (const row of rows(grid)) {
      for (const cell of cellsOf(row)) {
        const style = cell.getAttribute('style') ?? '';
        // Only custom properties are permitted, and only from decorations.
        const declarations = style.split(';').filter((d) => d.trim() !== '');
        for (const declaration of declarations) {
          expect(declaration.trim().startsWith('--'), `unexpected: ${declaration}`).toBe(true);
        }
      }
    }
  });

  it('leaves module-contributed markup with no style attribute', async () => {
    const grid = await mount();
    const treeCell = cellFor(rows(grid)[0]!, 'name');

    for (const element of treeCell.shadowRoot!.querySelectorAll('*')) {
      expect(element.getAttribute('style'), element.tagName).toBeNull();
    }
  });

  it('styles the sort indicator by class, not inline', async () => {
    const grid = await mount();
    grid.api.setSortModel([{ colId: 'price', direction: 'asc' }]);
    await settle();

    const indicator = headerFor(grid, 'price').shadowRoot!.querySelector(
      '[part="sort-indicator"]',
    )!;

    expect(indicator.getAttribute('style')).toBeNull();
    expect(indicator.classList.contains('ls-grid-sort-indicator')).toBe(true);
  });

  it('styles the selection checkbox by class, not inline', async () => {
    const grid = await mount();
    const checkbox = cellFor(rows(grid)[0]!, 'ls-grid-selection').shadowRoot!.querySelector(
      'ls-grid-selection-checkbox',
    )!;
    const input = checkbox.shadowRoot!.querySelector('input')!;

    expect(input.getAttribute('style')).toBeNull();
    expect(input.classList.contains('ls-grid-checkbox')).toBe(true);
  });

  it('takes the checkbox accent from the design system, not from the focus colour', async () => {
    // A ticked checkbox is painted by `accent-color`, which no token can reach
    // on its own — it is the one place a real declaration has to carry a
    // token through. This used to borrow `--grid-focus`, so a checked box was
    // the focus-ring colour: a ring says "the keyboard is here", an accent
    // says "this is on".
    const grid = await mount();
    const checkbox = cellFor(rows(grid)[0]!, 'ls-grid-selection').shadowRoot!.querySelector(
      'ls-grid-selection-checkbox',
    )!;
    const input = checkbox.shadowRoot!.querySelector('input')!;

    const accent = getComputedStyle(input).accentColor;
    const themeAccent = getComputedStyle(document.documentElement)
      .getPropertyValue('--theme-color-accent')
      .trim();

    expect(accent).not.toBe('auto');
    expect(accent).not.toBe(getComputedStyle(grid).getPropertyValue('--grid-focus-color').trim());
    expect(themeAccent).not.toBe('');
  });
});

/**
 * The size tokens decide how many rows fit as well as how tall they are drawn,
 * so the layout has to be given the same numbers as the stylesheet.
 */
describe('the size tokens', () => {
  const heightOfRow = (grid: Grid<Row>) =>
    cellFor(rows(grid)[0]!, 'name').getBoundingClientRect().height;
  const heightOfHeader = (grid: Grid<Row>) =>
    headerFor(grid, 'name').getBoundingClientRect().height;
  const planned = (grid: Grid<Row>) => grid.api.getLayout();

  it('are used where the options leave a size unset', async () => {
    const grid = await mount();

    expect(heightOfRow(grid)).toBe(24);
    expect(heightOfHeader(grid)).toBe(24);
  });

  it('set the height of rows and headings, in any unit', async () => {
    const grid = await mount({}, '--grid-row-height: calc(2rem + 4px); --grid-header-height: 50px');
    await waitFor(() => heightOfRow(grid) === 36, { description: 'the row height' });

    expect(heightOfHeader(grid)).toBe(50);
  });

  it('decide how many rows fit an instance', async () => {
    // 400px, less a 100px header, holds two 140px rows. The third starts another.
    const grid = await mount({}, '--grid-row-height: 140px; --grid-header-height: 100px');
    await waitFor(() => planned(grid).instances.length > 1, { description: 'a second instance' });

    expect(planned(grid).instances[0]!.rows).toHaveLength(2);
  });

  it('take effect when they change later', async () => {
    const grid = await mount();
    grid.style.setProperty('--grid-row-height', '40px');

    await waitFor(() => heightOfRow(grid) === 40, { description: 'the new row height' });
  });

  it('give way to the options', async () => {
    const grid = await mount({ rowHeight: 30 }, '--grid-row-height: 60px');
    await settle();

    expect(heightOfRow(grid)).toBe(30);
  });

  it('ignore a scaled ancestor', async () => {
    const grid = await mount();
    host!.style.transform = 'scale(2)';
    grid.style.setProperty('--grid-row-height', '40px');

    await waitFor(() => heightOfRow(grid) === 80, { description: 'the row, drawn at twice 40px' });
  });
});

it('draws the first row at the same height as the rest', async () => {
  const grid = await mount();
  const heights = rows(grid).map((row) => row.getBoundingClientRect().height);

  expect(heights).toEqual([24, 24, 24]);
});

it('takes the padding of cells and headings from tokens', async () => {
  const grid = await mount({}, '--grid-cell-padding: 3px 9px; --grid-header-padding: 2px 7px');

  expect(getComputedStyle(cellFor(rows(grid)[0]!, 'name')).padding).toBe('3px 9px');
  expect(getComputedStyle(headerFor(grid, 'name')).padding).toBe('2px 7px');
  // Within the row, which keeps its height.
  expect(cellFor(rows(grid)[0]!, 'name').getBoundingClientRect().height).toBe(24);
});

describe('a border token', () => {
  it('can be any width without clipping the last column', async () => {
    const grid = await mount({}, '--grid-instance-border: 5px dashed red');
    const outer = instance(grid).getBoundingClientRect();
    const last = headerFor(grid, 'price').getBoundingClientRect();

    expect(getComputedStyle(instance(grid)).borderRightWidth).toBe('5px');
    expect(last.right).toBeCloseTo(outer.right - 5, 1);
  });

  it('is the same width on a placeholder as on the instance it stands for', async () => {
    const grid = await mount(
      { maxInstances: 20 },
      '--grid-row-height: 200px; --grid-header-height: 100px; --grid-instance-border: 5px solid red',
    );
    grid.rowData = Array.from({ length: 20 }, (_, i) => ({
      id: `r${i}`,
      parentId: null,
      name: `R${i}`,
      price: i,
    }));
    await waitFor(() => grid.shadowRoot!.querySelector('.placeholder') !== null, {
      description: 'an offscreen instance',
    });

    expect(grid.shadowRoot!.querySelector('.placeholder')!.getBoundingClientRect().width).toBe(
      instance(grid).getBoundingClientRect().width,
    );
  });
});
