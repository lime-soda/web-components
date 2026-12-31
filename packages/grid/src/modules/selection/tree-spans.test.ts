import { describe, expect, it, vi } from 'vite-plus/test';
import { resolveColumns } from '../../columns/resolve-columns.js';
import { GridPipeline } from '../../pipeline/grid-pipeline.js';
import { ModuleRegistry } from '../module-registry.js';
import { TreeModule } from '../tree/tree-module.js';
import { TreeSelectionModule } from './tree/tree-selection-module.js';
import { SelectionModule } from './selection-module.js';
import { withOptions } from '../../testing/with-options.js';

/**
 * What a span means when it meets a group.
 *
 * A span used to hand every row it covered to selection, which expands a group
 * row to all of its children — so clipping the corner of a group selected the
 * whole thing. A range covers rows; only a group that is *entirely* covered, or
 * one whose contents are hidden behind it, stands for its children.
 */

interface Drink {
  id: string;
  parentId: string | null;
  name: string;
}

/** Two groups of four. */
const data: Drink[] = [
  { id: 'g0', parentId: null, name: 'Limes' },
  ...Array.from({ length: 4 }, (_, i) => ({ id: `g0-i${i}`, parentId: 'g0', name: `A${i}` })),
  { id: 'g1', parentId: null, name: 'Colas' },
  ...Array.from({ length: 4 }, (_, i) => ({ id: `g1-i${i}`, parentId: 'g1', name: `B${i}` })),
];

/** Shift-clicking a row's checkbox, which selects the span up to it. */
const shiftClick = (
  selection: { handleCheckbox: SelectionModule['handleCheckbox'] },
  rowId: string,
) => selection.handleCheckbox(rowId, true, true);

const setup = (expanded = true) => {
  const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
  pipeline.store.setRowData(data);

  const selection = new SelectionModule<Drink>();
  const tree = withOptions(new TreeModule<Drink>(), {
    getParentId: (drink) => drink.parentId,
    defaultExpanded: expanded,
  });
  const registry = new ModuleRegistry<Drink>({
    pipeline,
    getColumns: () => resolveColumns<Drink>([{ field: 'name' }]),
    dispatch: vi.fn(),
  });
  registry.register(tree);
  registry.register(selection);
  registry.register(
    withOptions(new TreeSelectionModule<Drink>(), { getParentId: (drink) => drink.parentId }),
  );
  registry.start();
  pipeline.projector.rows.get();

  return { selection, tree, pipeline };
};

const spanFrom = (from: string, to: string, expanded = true) => {
  const { selection } = setup(expanded);
  selection.setRowSelected(from, true);
  shiftClick(selection, to);
  return [...selection.getSelectedRows()].sort();
};

describe('a span meeting a group', () => {
  it('selects only the rows it crossed when it clips a group', () => {
    // From the third instrument of g0 to the second of g1: the g1 heading is in
    // the span, but only two of its four children are.
    expect(spanFrom('g0-i2', 'g1-i1')).toEqual(['g0-i2', 'g0-i3', 'g1-i0', 'g1-i1']);
  });

  it('selects the whole group when the span covers all of it', () => {
    expect(spanFrom('g0-i3', 'g1-i3')).toEqual(['g0-i3', 'g1-i0', 'g1-i1', 'g1-i2', 'g1-i3']);
  });

  it('agrees with selecting the group row directly when it covers the group', () => {
    const bySpan = spanFrom('g1-i0', 'g1-i3');

    const { selection } = setup();
    selection.setRowSelected('g1', true);

    expect(bySpan).toEqual([...selection.getSelectedRows()].sort());
  });

  it('reaches nothing extra when the span ends on a heading', () => {
    // The heading's children start past the end of the span, so it stands for
    // none of them.
    expect(spanFrom('g0-i1', 'g1')).toEqual(['g0-i1', 'g0-i2', 'g0-i3']);
  });

  it('takes the contents of a collapsed group, once those are known', () => {
    // Collapsed after being seen open, so the membership was learned. A span
    // over the headings means everything beneath them.
    const { selection, tree, pipeline } = setup();
    tree.collapseAll();
    pipeline.projector.rows.get();

    selection.setRowSelected('g0', true);
    shiftClick(selection, 'g1');

    expect([...selection.getSelectedRows()].sort()).toEqual([
      'g0-i0',
      'g0-i1',
      'g0-i2',
      'g0-i3',
      'g1-i0',
      'g1-i1',
      'g1-i2',
      'g1-i3',
    ]);
  });

  it('takes the contents of groups never opened, which the data knows about', () => {
    // The hierarchy comes from the data, so a group that has never been drawn
    // open still stands for what is inside it.
    expect(spanFrom('g0', 'g1', false)).toEqual([
      'g0-i0',
      'g0-i1',
      'g0-i2',
      'g0-i3',
      'g1-i0',
      'g1-i1',
      'g1-i2',
      'g1-i3',
    ]);
  });

  it('leaves the group indeterminate after a partial span', () => {
    const { selection } = setup();
    selection.setRowSelected('g1-i0', true);
    shiftClick(selection, 'g1-i1');

    expect(selection.getRowState('g1')).toBe('indeterminate');
  });

  it('shrinks back out of a group without stranding its rows', () => {
    const { selection } = setup();
    selection.setRowSelected('g0-i2', true);

    shiftClick(selection, 'g1-i2');
    shiftClick(selection, 'g0-i3');

    expect([...selection.getSelectedRows()].sort()).toEqual(['g0-i2', 'g0-i3']);
  });

  it('is unaffected with no hierarchy, where every row is its own', () => {
    const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
    pipeline.store.setRowData(data);
    const selection = new SelectionModule<Drink>();
    const registry = new ModuleRegistry<Drink>({
      pipeline,
      getColumns: () => resolveColumns<Drink>([{ field: 'name' }]),
      dispatch: vi.fn(),
    });
    registry.register(selection);
    registry.start();
    pipeline.projector.rows.get();

    selection.setRowSelected('g0-i2', true);
    shiftClick(selection, 'g1');

    // Flat: the rows between, headings included, exactly as they are listed.
    expect([...selection.getSelectedRows()].sort()).toEqual(['g0-i2', 'g0-i3', 'g1']);
  });
});
