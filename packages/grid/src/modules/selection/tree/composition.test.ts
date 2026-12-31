import { describe, expect, it, vi } from 'vite-plus/test';
import { resolveColumns } from '../../../columns/resolve-columns.js';
import { GridPipeline } from '../../../pipeline/grid-pipeline.js';
import { ModuleRegistry } from '../../module-registry.js';
import type { GridModule } from '../../types.js';
import type { SelectionMembership } from '../membership.js';
import { TreeModule } from '../../tree/tree-module.js';
import { SelectionModule } from '../selection-module.js';
import { TreeSelectionModule } from './tree-selection-module.js';
import { withOptions } from '../../../testing/with-options.js';

/**
 * The seam between flat selection and hierarchy.
 *
 * Core selection is flat by construction: it holds ids and every row stands for
 * itself. Everything a group implies — leaves, indeterminate state, coverage of
 * a collapsed group — arrives with this module and leaves with it.
 */

interface Drink {
  id: string;
  parentId: string | null;
  name: string;
}

const data: Drink[] = [
  { id: 'g', parentId: null, name: 'Limes' },
  { id: 'a', parentId: 'g', name: 'A' },
  { id: 'b', parentId: 'g', name: 'B' },
];

const setup = (withGroup: boolean) => {
  const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
  pipeline.store.setRowData(data);
  const selection = new SelectionModule<Drink>();
  const treeSelection = withOptions(new TreeSelectionModule<Drink>(), {
    getParentId: (drink) => drink.parentId,
  });
  const registry = new ModuleRegistry<Drink>({
    pipeline,
    getColumns: () => resolveColumns<Drink>([{ field: 'name' }]),
    dispatch: vi.fn(),
  });
  registry.register(
    withOptions(new TreeModule<Drink>(), { getParentId: (d) => d.parentId, defaultExpanded: true }),
  );
  registry.register(selection);
  if (withGroup) registry.register(treeSelection);
  registry.start();
  pipeline.projector.rows.get();
  return { selection, treeSelection, registry, pipeline };
};

describe('selection without the tree module', () => {
  it('selects the group row alone, standing for nothing else', () => {
    const { selection } = setup(false);

    selection.setRowSelected('g', true);

    expect(selection.getSelectedRows()).toEqual(['g']);
  });

  it('never reports indeterminate, because a flat row cannot be partly selected', () => {
    const { selection } = setup(false);

    selection.setRowSelected('a', true);

    expect(selection.getRowState('g')).toBe('unchecked');
    expect(selection.getRowState('a')).toBe('checked');
  });

  it('counts the group as one of the rows select-all reaches', () => {
    const { selection } = setup(false);

    selection.selectAll();

    expect([...selection.getSelectedRows()].sort()).toEqual(['a', 'b', 'g']);
  });
});

describe('selection with the tree module', () => {
  it('makes the group stand for its children', () => {
    const { selection } = setup(true);

    selection.setRowSelected('g', true);

    expect([...selection.getSelectedRows()].sort()).toEqual(['a', 'b']);
  });

  it('reports a partly selected group as indeterminate', () => {
    const { selection } = setup(true);

    selection.setRowSelected('a', true);

    expect(selection.getRowState('g')).toBe('indeterminate');
  });

  it('leaves the headings out of select-all', () => {
    const { selection } = setup(true);

    selection.selectAll();

    expect([...selection.getSelectedRows()].sort()).toEqual(['a', 'b']);
  });

  it('declares its dependency, so the registry can order and check it', () => {
    const treeSelection = withOptions(new TreeSelectionModule<Drink>(), {
      getParentId: (drink) => drink.parentId,
    });

    expect(treeSelection.dependsOn).toEqual(['selection']);
  });

  it('refuses to start without the module it depends on', () => {
    const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
    const registry = new ModuleRegistry<Drink>({
      pipeline,
      getColumns: () => resolveColumns<Drink>([{ field: 'name' }]),
      dispatch: vi.fn(),
    });
    registry.register(
      withOptions(new TreeSelectionModule<Drink>(), { getParentId: (drink) => drink.parentId }),
    );

    expect(() => registry.start()).toThrow(/selection/);
  });

  it('restores flat membership when it is torn down', () => {
    const { selection, registry } = setup(true);
    selection.setRowSelected('g', true);
    expect([...selection.getSelectedRows()].sort()).toEqual(['a', 'b']);

    registry.destroy();
    selection.clearSelection();
    selection.setRowSelected('g', true);

    // Back to the group standing only for itself.
    expect(selection.getSelectedRows()).toEqual(['g']);
  });

  describe('one provider per job', () => {
    /**
     * Two modules with different ideas of what a row id stands for are not
     * composable — one would be wrong about every row. Each declares what it
     * provides and selection finds it, so the clash is visible at registration
     * rather than decided by whichever registered last.
     */
    const rival = (id: string) => ({
      id,
      provideSelectionMembership: (): SelectionMembership => ({
        leavesOf: (rowId: string) => [rowId],
        allLeaves: () => [],
        covers: (rowId: string, selected: ReadonlySet<string>) => selected.has(rowId),
        withdraw: () => {},
      }),
    });

    const registryWith = (...modules: GridModule<Drink>[]) => {
      const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
      pipeline.store.setRowData(data);
      const registry = new ModuleRegistry<Drink>({
        pipeline,
        getColumns: () => resolveColumns<Drink>([{ field: 'name' }]),
        dispatch: vi.fn(),
      });
      for (const module of modules) registry.register(module);
      return registry;
    };

    it('refuses two membership providers, naming both', () => {
      const registry = registryWith(
        new SelectionModule<Drink>(),
        withOptions(new TreeSelectionModule<Drink>(), { getParentId: (drink) => drink.parentId }),
        rival('selection-group') as unknown as GridModule<Drink>,
      );

      expect(() => registry.start()).toThrow(/"selection-tree" and "selection-group"/);
    });

    it('is happy with exactly one', () => {
      const registry = registryWith(
        new SelectionModule<Drink>(),
        withOptions(new TreeSelectionModule<Drink>(), { getParentId: (drink) => drink.parentId }),
      );

      expect(() => registry.start()).not.toThrow();
    });

    it('is happy with none, and answers flat', () => {
      const selection = new SelectionModule<Drink>();
      const registry = registryWith(selection);
      registry.start();

      selection.setRowSelected('g', true);

      expect(selection.getSelectedRows()).toEqual(['g']);
    });
  });
});
