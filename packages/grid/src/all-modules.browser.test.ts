import { afterEach, describe, expect, it } from 'vite-plus/test';
import './layouts.js';
import './index.js';
import './layouts.js';
import type { ColumnDef } from './columns/types.js';
import type { GridOptions } from './controller/grid-controller.js';
import type { Grid } from './components/grid.js';
import { TreeModule } from './modules/tree/index.js';
import { SortModule } from './modules/sort/index.js';
import { FilterModule } from './modules/filter/index.js';
import { SelectionModule } from './modules/selection/index.js';
import { TreeSelectionModule } from './modules/selection/tree/index.js';
import { CellFlashModule } from './modules/cell-flash/index.js';

/**
 * What every module installed at once does that no user can see.
 *
 * How the modules behave together — which column owns the expander, what a
 * filter leaves a group to select, whether the keyboard walks into a control —
 * is driven through the interface in `Grid/Tests/All modules`. What is left
 * here is the part with no gesture behind it: that the registry holds them all,
 * that their state survives a round trip through save and restore, and that
 * pulling the grid out of the document with all of them installed tears down
 * without throwing.
 */

interface Drink {
  id: string;
  parentId: string | null;
  instrument: string;
  price: number;
}

const columns: ColumnDef<Drink>[] = [
  { field: 'instrument', width: 200 },
  { field: 'price', width: 100, valueFormatter: ({ value }) => (value as number).toFixed(2) },
];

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

/** Three categories of four instruments. */
const data: Drink[] = ['a', 'b', 'c'].flatMap((group, g) => [
  { id: `g${g}`, parentId: null, instrument: `Group ${group.toUpperCase()}`, price: 0 },
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `g${g}-i${i}`,
    parentId: `g${g}`,
    instrument: `${group.toUpperCase()} instrument ${i}`,
    price: 100 + g * 10 + i,
  })),
]);

let host: HTMLDivElement | undefined;

const getParentId = (drink: Drink) => drink.parentId;

const allModules = () => [
  new TreeModule<Drink>(),
  new SortModule<Drink>(),
  new FilterModule<Drink>(),
  new SelectionModule<Drink>(),
  new TreeSelectionModule<Drink>(),
  new CellFlashModule<Drink>(),
];

async function mount(overrides: Partial<GridOptions<Drink>> = {}): Promise<Grid<Drink>> {
  host = document.createElement('div');
  host.style.cssText = 'width:900px;height:400px';
  document.body.append(host);

  const grid = document.createElement('ls-grid') as Grid<Drink>;
  grid.gridOptions = {
    columns,
    rowHeight: 32,
    headerHeight: 32,
    modules: allModules(),
    tree: { getParentId, defaultExpanded: true },
    treeSelection: { getParentId },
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

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

afterEach(() => {
  host?.remove();
  host = undefined;
});

describe('all v1 modules together', () => {
  it('registers every module', async () => {
    const grid = await mount();

    for (const id of ['tree', 'sort', 'filter', 'selection', 'cellFlash', 'treeSelection']) {
      expect(grid.api.getModule(id), id).toBeDefined();
    }
  });

  describe('module state', () => {
    it('round-trips every module through getState and setState', async () => {
      const grid = await mount();
      grid.api.sort.setModel([{ colId: 'price', direction: 'asc' }]);
      grid.api.selection.setSelected('g0-i0', true);
      grid.api.tree.collapseAll();
      await settle();

      const saved = JSON.parse(JSON.stringify(grid.api.getState()));

      grid.api.sort.clear();
      grid.api.selection.clear();
      grid.api.tree.expandAll();
      await settle();

      grid.api.setState(saved);
      await settle();

      expect(grid.api.sort.getModel()).toEqual([{ colId: 'price', direction: 'asc' }]);
      expect(grid.api.selection.getRowIds()).toEqual(['g0-i0']);
      expect(grid.api.tree.isExpanded('g0')).toBe(false);
    });
  });

  describe('teardown', () => {
    it('stops cleanly with every module installed, and starts again', async () => {
      const grid = await mount();
      const before = grid.api.getLayout().instances.map((instance) => instance.rows);

      expect(() => host!.remove()).not.toThrow();
      await settle();
      document.body.append(host!);
      await settle();

      expect(grid.api.getLayout().instances.map((instance) => instance.rows)).toEqual(before);
    });
  });
});
