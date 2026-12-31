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
    modules: [new TreeModule<Row>(), new SortModule<Row>(), new SelectionModule<Row>()],
    tree: { getParentId: (row) => row.parentId, defaultExpanded: true },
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
    grid.api.sort.setModel([{ colId: 'price', direction: 'asc' }]);
    await settle();

    const indicator = headerFor(grid, 'price').shadowRoot!.querySelector(
      '[part="sort-indicator"]',
    )!;

    expect(indicator.getAttribute('style')).toBeNull();
    expect(indicator.classList.contains('ls-grid-sort-indicator')).toBe(true);
  });

  const checkboxOf = (grid: Grid<Row>) =>
    cellFor(rows(grid)[0]!, 'ls-grid-selection')
      .shadowRoot!.querySelector('ls-grid-selection-checkbox')!
      .shadowRoot!.querySelector('ls-checkbox')!;

  it('styles the selection checkbox by class, not inline', async () => {
    const checkbox = checkboxOf(await mount());

    expect(checkbox.getAttribute('style')).toBeNull();
    expect(checkbox.classList.contains('ls-grid-checkbox')).toBe(true);
  });

  it('gives the selection checkbox the size and colour of its own tokens', async () => {
    const grid = await mount({}, '--grid-checkbox-size: 20px; --grid-checkbox-color: rgb(1, 2, 3)');
    grid.api.selection.setSelected('g', true);
    await settle();
    const checkbox = checkboxOf(grid);
    const field = checkbox.shadowRoot!.querySelector('input')!;

    expect(checkbox.getBoundingClientRect().width).toBe(20);
    expect(field.checked).toBe(true);
    expect(getComputedStyle(field).backgroundColor).toBe('rgb(1, 2, 3)');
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
  it('is drawn over the edge, and changes no size', async () => {
    const grid = await mount({}, '--grid-instance-border: 5px dashed red');
    const outer = instance(grid).getBoundingClientRect();
    const last = headerFor(grid, 'price').getBoundingClientRect();

    expect(getComputedStyle(instance(grid), '::after').borderRightWidth).toBe('5px');
    expect(outer.width).toBe(grid.api.getLayout().instances[0]!.width);
    expect(last.right).toBe(outer.right);
  });
});
