import { describe, expect, it, vi } from 'vite-plus/test';
import '../layouts.js';
import { GridController, type GridOptions } from '../controller/grid-controller.js';
import type { FeatureOption } from '../api/types.js';
import { CellFlashModule } from './cell-flash/index.js';
import { ClipboardModule } from './clipboard/index.js';
import { EditModule } from './edit/index.js';
import { FilterModule } from './filter/index.js';
import { SelectionModule } from './selection/index.js';
import { TreeSelectionModule } from './selection/tree/index.js';
import { SortModule } from './sort/index.js';
import { TreeModule } from './tree/index.js';

interface Row {
  id: string;
  name: string;
  desk: string | null;
  region: string | null;
}

const rows: Row[] = [
  { id: 'a', name: 'A', desk: null, region: null },
  { id: 'b', name: 'B', desk: 'a', region: null },
  { id: 'c', name: 'C', desk: null, region: 'a' },
];

const byDesk = (row: Row) => row.desk;
const byRegion = (row: Row) => row.region;

const everyModule = () => [
  new TreeModule<Row>(),
  new SortModule<Row>(),
  new FilterModule<Row>(),
  new SelectionModule<Row>(),
  new TreeSelectionModule<Row>(),
  new CellFlashModule<Row>(),
  new ClipboardModule<Row>(),
  new EditModule<Row>(),
];

const required = { tree: { getParentId: byDesk }, treeSelection: { getParentId: byDesk } };

const create = (options: Partial<GridOptions<Row>> = {}) => {
  const controller = new GridController<Row>(
    { columns: [{ field: 'name' }], modules: everyModule(), ...required, ...options },
    () => {},
  );
  controller.pipeline.store.setRowData(rows);
  return controller;
};

/** Every feature, with two settings that differ. A new one belongs in here. */
const features: [key: string, first: unknown, second: unknown][] = [
  ['tree', { getParentId: byDesk }, { getParentId: byRegion }],
  ['sort', { multiSort: false }, { resortOnValueChange: true }],
  ['filter', (row: Row) => row.id === 'a', (row: Row) => row.id === 'b'],
  ['selection', { mode: 'single' }, { clickToSelect: true }],
  ['treeSelection', { getParentId: byDesk }, { getParentId: byRegion, scope: 'self' }],
  ['cellFlash', { directional: false }, { directional: true }],
  ['keyboard', { instanceJump: false }, { instanceJump: true }],
  ['clipboard', { copyOnKeyboard: false }, { excludeColumns: ['name'] }],
  ['edit', { editable: true }, { editOnTyping: false }],
];

describe.each(features)('%s', (key, first, second) => {
  const name = key as FeatureOption;
  const read = (controller: GridController<Row>) => controller.api.getOption(name);
  const write = (controller: GridController<Row>, value: unknown) =>
    controller.api.setOption(name, value as never);

  it('is set by its key in the config', () => {
    const controller = create({ [key]: first });
    expect(read(controller)).toEqual(first);

    controller.setOptions({ [key]: second });
    expect(read(controller)).toEqual(second);
  });

  it('is replaced by setOption', () => {
    const controller = create({ [key]: first });
    write(controller, second);

    expect(read(controller)).toEqual(second);
  });

  it('keeps what the api set when the config is given again unchanged', () => {
    const controller = create({ [key]: first });
    write(controller, second);
    // Written out afresh, as an application does that builds its config inline.
    const again = typeof first === 'function' ? first : { ...(first as object) };
    controller.setOptions({ [key]: again, rowHeight: 40 });

    expect(read(controller)).toEqual(second);
  });

  it.skipIf(key.startsWith('tree'))('goes back to its defaults when given nothing', () => {
    const controller = create({ [key]: first });
    write(controller, undefined);

    expect(read(controller)).toBeUndefined();
  });

  // The keyboard is core, so there is no module to leave out.
  it.skipIf(key === 'keyboard')('is refused when its module is not installed', () => {
    expect(() =>
      create({ modules: [], tree: undefined, treeSelection: undefined, [key]: first } as never),
    ).toThrow(`The grid option "${key}" is set, but nothing uses it.`);

    const without = create({ modules: [], tree: undefined, treeSelection: undefined } as never);
    expect(() => write(without, first)).toThrow(`"${key}" is set, but nothing uses it.`);
  });
});

it('refuses a misspelt option, when first set and later', () => {
  expect(() => create({ rowHieght: 20 } as never)).toThrow('"rowHieght"');
  expect(() => create().setOptions({ rowHieght: 20 } as never)).toThrow('"rowHieght"');
});

it('refuses an option of the grid itself through the api', () => {
  const { api } = create();
  expect(() => api.setOption('rowHeight' as FeatureOption, undefined)).toThrow(
    'Set it in gridOptions',
  );
});

it.each(['rowHeight', 'columns', 'refresh', 'setOption'])(
  'refuses a module called "%s", which is something else already',
  (id) => {
    expect(() => create({ modules: [...everyModule(), { id }] })).toThrow(`"${id}"`);
  },
);

it('gives a module the api to work the others with', () => {
  const init = vi.fn();
  const controller = create({ modules: [...everyModule(), { id: 'mine', init }] });

  expect(init.mock.calls[0]![0].api).toBe(controller.api);
});

it('says what the tree modules need when they are given nothing', () => {
  expect(() => create({ tree: undefined } as never)).toThrow('`tree` in the grid options');
  expect(() => create({ treeSelection: undefined } as never)).toThrow('`treeSelection` in');
});

it('rebuilds the tree when what makes a row a child changes', () => {
  const controller = create({ tree: { getParentId: byDesk, defaultExpanded: true } });
  const depths = () =>
    Object.fromEntries(
      controller.pipeline.projector.rows.get().map((row) => [row.rowId, row.meta?.['depth']]),
    );
  expect(depths()).toEqual({ a: 0, b: 1, c: 0 });

  controller.api.setOption('tree', { getParentId: byRegion, defaultExpanded: true });
  expect(depths()).toEqual({ a: 0, b: 0, c: 1 });
});

it('keeps an editor open through a change of settings that still allows it', () => {
  const controller = create({ edit: { editable: true } });
  controller.api.edit.start('a', 'name');

  controller.api.setOption('edit', { editable: true, editOnTyping: false });
  expect(controller.api.edit.getCell()).toEqual({ rowId: 'a', colId: 'name' });

  controller.api.setOption('edit', { editable: false });
  expect(controller.api.edit.getCell()).toBeNull();
});

it('says several rows can be selected when no mode is given', () => {
  const controller = create();
  expect(controller.registry.multiSelectable()).toBe(true);

  controller.api.setOption('selection', { mode: 'single' });
  expect(controller.registry.multiSelectable()).toBe(false);
});

it('gives a module its settings once when they do not change', () => {
  const configure = vi.fn();
  const module = { id: 'mine', configure };
  const options = { modules: [...everyModule(), module], mine: { a: 1 } } as never;
  create(options).setOptions({ mine: { a: 1 } } as never);

  expect(configure).toHaveBeenCalledTimes(1);
});
