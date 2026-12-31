import { describe, expect, it } from 'vite-plus/test';
import { resolveColumns } from '../../columns/resolve-columns.js';
import type { ColumnDefs } from '../../columns/types.js';
import { GridPipeline } from '../../pipeline/grid-pipeline.js';
import { ModuleRegistry } from '../module-registry.js';
import type { GridModule } from '../types.js';
import { EditModule, type EditModuleOptions } from './edit-module.js';
import { withOptions } from '../../testing/with-options.js';

/**
 * What an edit decides, without a browser.
 *
 * The parts worth testing here are the ones a story cannot see: which cells
 * accept an edit at all, what is written where, and what happens when the same
 * value comes back. Typing, focus and the editor element itself belong to the
 * story tests, which drive them the way a person does.
 */

interface Drink {
  id: string;
  instrument: string;
  price: number;
  desk: { trader: string };
}

const data: Drink[] = [
  { id: 'a', instrument: 'Lime No. 4', price: 101.25, desk: { trader: 'RM' } },
  { id: 'b', instrument: 'Lime No. 1', price: 98.5, desk: { trader: 'JP' } },
  // A third, because filling down needs somewhere to fill to and two rows
  // cannot tell a fill from a copy of one row into one other.
  { id: 'c', instrument: 'Cola No. 2', price: 100.125, desk: { trader: 'KL' } },
];

const columns: ColumnDefs<Drink> = [
  { field: 'instrument', headerName: 'Instrument', editable: true },
  { field: 'price', headerName: 'Price', valueType: 'number', editable: true },
  { field: 'desk.trader', headerName: 'Trader', editable: true },
  { field: 'legs.1.price', headerName: 'Leg', editable: true },
  { field: 'id', headerName: 'Id' },
];

const setup = (
  options: EditModuleOptions = {},
  defs: ColumnDefs<Drink> = columns,
  extra: GridModule<Drink>[] = [],
) => {
  const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
  pipeline.store.setRowData(data);

  const events: { type: string; detail: unknown }[] = [];
  const edit = withOptions(new EditModule<Drink>(), options);
  const registry = new ModuleRegistry<Drink>({
    pipeline,
    getColumns: () => resolveColumns<Drink>(defs),
    dispatch: (type, detail) => events.push({ type, detail }),
  });
  for (const module of extra) registry.register(module);
  registry.register(edit);
  registry.start();
  pipeline.projector.rows.get();

  const rowOf = (id: string) => pipeline.store.getRowNode(id)!.data;
  return { edit, pipeline, events, rowOf, registry };
};

/** Opens an edit, reports a value the way an editor would, and closes it. */
const type = (edit: EditModule<Drink>, rowId: string, colId: string, value: unknown) => {
  edit.startEditing(rowId, colId);
  reportFromEditor(edit, value);
};

/**
 * Stands in for the editor element.
 *
 * `cellContent` is what hands an editor its `commitValue`, so calling it is how
 * a test reaches the same channel a real editor uses rather than inventing a
 * second one.
 */
const reportFromEditor = (edit: EditModule<Drink>, value: unknown) => {
  const editing = edit.getEditingCell()!;
  const template = edit.cellContent({
    row: { id: editing.rowId, rowId: editing.rowId },
    node: undefined,
    // Only colId and valueType are read for this purpose.
    column: { colId: editing.colId, valueType: 'text' } as never,
    value: undefined,
  })!;
  const report = template.values.find((v) => typeof v === 'function') as (v: unknown) => void;
  report(value);
};

describe('EditModule', () => {
  describe('which cells open', () => {
    it('opens an editable column', () => {
      const { edit } = setup();

      expect(edit.startEditing('a', 'instrument')).toBe(true);
      expect(edit.getEditingCell()).toEqual({ rowId: 'a', colId: 'instrument' });
    });

    it('refuses a column that did not opt in', () => {
      // Editable-by-default turns every stray Enter into a write.
      const { edit } = setup();

      expect(edit.startEditing('a', 'id')).toBe(false);
      expect(edit.getEditingCell()).toBeNull();
    });

    it('opts every column in when the module says so', () => {
      const { edit } = setup({ editable: true });

      expect(edit.startEditing('a', 'id')).toBe(true);
    });

    it('lets a column overrule the module', () => {
      const { edit } = setup({ editable: true }, [
        { field: 'instrument', headerName: 'Instrument', editable: false },
      ]);

      expect(edit.startEditing('a', 'instrument')).toBe(false);
    });

    it('asks a predicate about the row it is on', () => {
      // The case this exists for: a closed trade is history, an open one is not.
      const { edit } = setup({}, [
        {
          field: 'instrument',
          headerName: 'Instrument',
          editable: ({ data }) => data.id !== 'b',
        },
      ]);

      expect(edit.startEditing('a', 'instrument')).toBe(true);
      edit.stopEditing(false);
      expect(edit.startEditing('b', 'instrument')).toBe(false);
    });

    it('refuses a row that is not there', () => {
      const { edit } = setup();

      expect(edit.startEditing('nope', 'instrument')).toBe(false);
    });
  });

  describe('committing', () => {
    it('writes what the editor reported', () => {
      const { edit, rowOf } = setup();
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.stopEditing(true);

      expect(rowOf('a').instrument).toBe('Lime No. 5');
    });

    it('writes through a dot path without disturbing its siblings', () => {
      const { edit, rowOf } = setup();
      type(edit, 'a', 'desk.trader', 'AB');

      edit.stopEditing(true);

      expect(rowOf('a').desk.trader).toBe('AB');
      expect(rowOf('a').instrument).toBe('Lime No. 4');
    });

    it('keeps a list a list when a path goes through one', () => {
      const { edit, pipeline } = setup();
      const before = { ...pipeline.store.getRow('a')!, legs: [{ price: 1 }, { price: 2 }] };
      pipeline.store.applyTransaction({ update: [before] });
      type(edit, 'a', 'legs.1.price', 3);

      edit.stopEditing(true);

      expect(pipeline.store.getRow('a')).toMatchObject({ legs: [{ price: 1 }, { price: 3 }] });
      expect((pipeline.store.getRow('a') as typeof before).legs).toBeInstanceOf(Array);
      expect(before.legs[1]).toEqual({ price: 2 });
    });

    it('replaces the row rather than mutating it', () => {
      // The store detects a change by identity, so a mutated row is one that
      // has changed and does not look like it.
      const { edit, pipeline } = setup();
      const before = pipeline.store.getRowNode('a')!.data;
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.stopEditing(true);

      expect(pipeline.store.getRowNode('a')!.data).not.toBe(before);
      expect(before.instrument).toBe('Lime No. 4');
    });

    it('leaves the row alone when the value is unchanged', () => {
      // Writing anyway would emit a change event, which a listener acts on.
      const { edit, pipeline, events } = setup();
      const before = pipeline.store.getRowNode('a')!.data;
      type(edit, 'a', 'instrument', 'Lime No. 4');

      edit.stopEditing(true);

      expect(pipeline.store.getRowNode('a')!.data).toBe(before);
      expect(events.filter((e) => e.type === 'ls-grid-cell-value-changed')).toHaveLength(0);
    });

    it('writes nothing when the editor never reported', () => {
      const { edit, pipeline } = setup();
      const before = pipeline.store.getRowNode('a')!.data;
      edit.startEditing('a', 'instrument');

      edit.stopEditing(true);

      expect(pipeline.store.getRowNode('a')!.data).toBe(before);
    });

    it('announces the change with both values', () => {
      const { edit, events } = setup();
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.stopEditing(true);

      const changed = events.find((e) => e.type === 'ls-grid-cell-value-changed');
      expect(changed?.detail).toMatchObject({
        rowId: 'a',
        colId: 'instrument',
        oldValue: 'Lime No. 4',
        newValue: 'Lime No. 5',
      });
    });
  });

  describe('cancelling', () => {
    it('discards what was typed', () => {
      const { edit, rowOf } = setup();
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.stopEditing(false);

      expect(rowOf('a').instrument).toBe('Lime No. 4');
      expect(edit.getEditingCell()).toBeNull();
    });

    it('says so when it closes', () => {
      const { edit, events } = setup();
      edit.startEditing('a', 'instrument');

      edit.stopEditing(false);

      expect(events.find((e) => e.type === 'ls-grid-cell-edit-stopped')?.detail).toMatchObject({
        committed: false,
      });
    });
  });

  describe('valueSetter', () => {
    it('is used instead of the field', () => {
      // The case that needs it: a column whose value is computed has no field
      // to write back to.
      const { edit, rowOf } = setup({}, [
        {
          colId: 'initials',
          headerName: 'Trader',
          editable: true,
          valueGetter: ({ data }) => data.desk.trader,
          valueSetter: ({ value, data }) => ({ ...data, desk: { trader: String(value) } }),
        },
      ]);
      type(edit, 'a', 'initials', 'ZZ');

      edit.stopEditing(true);

      expect(rowOf('a').desk.trader).toBe('ZZ');
    });

    it('abandons the write when it returns undefined', () => {
      // How a setter rejects a value it cannot use, rather than throwing into
      // the middle of a keystroke.
      const { edit, pipeline } = setup({}, [
        {
          field: 'instrument',
          headerName: 'Instrument',
          editable: true,
          valueSetter: () => undefined,
        },
      ]);
      const before = pipeline.store.getRowNode('a')!.data;
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.stopEditing(true);

      expect(pipeline.store.getRowNode('a')!.data).toBe(before);
    });

    it('is required by a column with no field', () => {
      // Without one there is nowhere to put the value, so the write is dropped
      // rather than guessed at.
      const { edit, pipeline } = setup({}, [
        { colId: 'computed', headerName: 'Computed', editable: true, valueGetter: () => 'x' },
      ]);
      const before = pipeline.store.getRowNode('a')!.data;
      type(edit, 'a', 'computed', 'y');

      edit.stopEditing(true);

      expect(pipeline.store.getRowNode('a')!.data).toBe(before);
    });
  });

  describe('a value that is refused', () => {
    const refusing: ColumnDefs<Drink> = [
      {
        field: 'price',
        headerName: 'Price',
        editable: true,
        valueSetter: ({ value, data }) =>
          (value as number) > 0 ? { ...data, price: value as number } : undefined,
      },
      { field: 'instrument', headerName: 'Instrument', editable: true },
    ];
    const press = (edit: EditModule<Drink>, key: string) =>
      edit.onKeyDown({ key } as unknown as KeyboardEvent);
    const refusals = (events: { type: string; detail: unknown }[]) =>
      events.filter((event) => event.type === 'ls-grid-cell-edit-refused').map((e) => e.detail);

    it.each(['Enter', 'Tab'])('stays open to be put right after %s', (key) => {
      const { edit, events, rowOf } = setup({}, refusing);
      type(edit, 'a', 'price', -1);

      press(edit, key);
      press(edit, key);

      expect(edit.getEditingCell()).toEqual({ rowId: 'a', colId: 'price' });
      // Said once, however often it is asked for.
      expect(refusals(events)).toEqual([
        { rowId: 'a', colId: 'price', value: -1, reason: 'refused' },
      ]);

      reportFromEditor(edit, 5);
      press(edit, key);

      expect(edit.getEditingCell()).toBeNull();
      expect(rowOf('a').price).toBe(5);
      expect(events.filter((e) => e.type === 'ls-grid-cell-value-changed')).toHaveLength(1);
    });

    it('is dropped when the editor is closed any other way', () => {
      const { edit, events, rowOf } = setup({}, refusing);
      type(edit, 'a', 'price', -1);

      edit.stopEditing(true);

      expect(edit.getEditingCell()).toBeNull();
      expect(rowOf('a').price).toBe(101.25);
      expect(refusals(events)).toHaveLength(1);
      expect(events.at(-1)!.detail).toMatchObject({ committed: false });
    });

    it('is not announced again by closing after it was', () => {
      const { edit, events } = setup({}, refusing);
      type(edit, 'a', 'price', -1);
      press(edit, 'Enter');

      edit.stopEditing(true);

      expect(refusals(events)).toHaveLength(1);
    });
  });

  it('leaves an editor open that was opened on hearing of a save', () => {
    for (const close of [
      (edit: EditModule<Drink>) => edit.stopEditing(true),
      (edit: EditModule<Drink>) =>
        void edit.onKeyDown({ key: 'Enter' } as unknown as KeyboardEvent),
    ]) {
      const { edit, events } = setup();
      const push = events.push.bind(events);
      events.push = (event) => {
        if (event.type === 'ls-grid-cell-value-changed') edit.startEditing('b', 'instrument');
        return push(event);
      };
      type(edit, 'a', 'instrument', 'Lime No. 5');

      close(edit);

      expect(edit.getEditingCell()).toEqual({ rowId: 'b', colId: 'instrument' });
    }
  });

  describe('one at a time', () => {
    it('commits the open edit when another opens', () => {
      // Two editors is not a state to reconcile: which value won would depend
      // on the order the clicks arrived in.
      const { edit, rowOf } = setup();
      type(edit, 'a', 'instrument', 'Lime No. 5');

      edit.startEditing('b', 'instrument');

      expect(rowOf('a').instrument).toBe('Lime No. 5');
      expect(edit.getEditingCell()).toEqual({ rowId: 'b', colId: 'instrument' });
    });

    it('closing when nothing is open does nothing', () => {
      const { edit, events } = setup();

      edit.stopEditing(true);

      expect(events).toHaveLength(0);
    });
  });
});
