import { describe, expect, it, vi } from 'vite-plus/test';
import '../layouts.js';
import type { ModuleContext } from '../modules/types.js';
import { SortModule } from '../modules/sort/index.js';
import { GridController, type GridOptions } from './grid-controller.js';

interface Row {
  id: string;
  name: string;
  price: number;
}

const rows: Row[] = [
  { id: 'a', name: 'Lime', price: 1 },
  { id: 'b', name: 'Cola', price: 2 },
];
const columns = [{ field: 'name' }, { field: 'price' }];

const create = (options: Partial<GridOptions<Row>> = {}) => {
  const dispatch = vi.fn();
  const controller = new GridController<Row>({ columns, ...options }, dispatch);
  controller.api.setRowData(rows);
  return { controller, api: controller.api, dispatch };
};

const colIds = (controller: GridController<Row>) =>
  controller.api.getColumns().map(({ colId }) => colId);

describe('columns set through the api', () => {
  it('stay when the options change something else', () => {
    const { controller, api } = create();
    api.setColumnDefs([{ field: 'price' }]);

    controller.setOptions({ columns, rowHeight: 40 });
    expect(colIds(controller)).toEqual(['price']);

    // Written out afresh, as an application does that builds its config inline.
    controller.setOptions({ columns: [{ field: 'name' }, { field: 'price' }], rowHeight: 30 });
    expect(colIds(controller)).toEqual(['price']);
  });

  it('are replaced by options with other columns', () => {
    const { controller, api } = create();
    api.setColumnDefs([{ field: 'price' }]);

    controller.setOptions({ columns: [{ field: 'name' }] });
    expect(colIds(controller)).toEqual(['name']);

    // The first ones again, which differ from the last.
    controller.setOptions({ columns });
    expect(colIds(controller)).toEqual(['name', 'price']);
  });
});

it('numbers columns where they are, after a module has moved them', () => {
  const { controller } = create({
    modules: [{ id: 'reverse', transformColumns: (all) => [...all].reverse() }],
  });

  expect(controller.api.getColumns().map(({ colId, index }) => [colId, index])).toEqual([
    ['price', 0],
    ['name', 1],
  ]);
});

describe('modules', () => {
  it('cannot be added or taken away once the grid is made', () => {
    const { controller } = create({ modules: [new SortModule<Row>()] });

    expect(() => controller.setOptions({ modules: [] })).toThrow('modules');
    expect(() =>
      controller.setOptions({ modules: [new SortModule<Row>(), { id: 'late' }] }),
    ).toThrow('modules');
  });

  it('can be given again, or made again as part of the same options', () => {
    const { controller } = create({ modules: [new SortModule<Row>()] });

    expect(() => controller.setOptions({ modules: [new SortModule<Row>()] })).not.toThrow();
  });
});

describe('getRowId', () => {
  it('can be written out again, and is used from then on', () => {
    const { controller, api } = create();
    const getRowId = vi.fn((row: Row) => row.id);
    controller.setOptions({ getRowId });
    getRowId.mockClear();

    api.applyTransaction({ add: [{ id: 'c', name: 'Tonic', price: 3 }] });
    expect(getRowId).toHaveBeenCalled();
  });

  it('cannot give the rows there are another id', () => {
    const { controller } = create();
    expect(() => controller.setOptions({ getRowId: (row) => row.name })).toThrow('getRowId');
  });
});

describe('ls-grid-data-changed', () => {
  const sent = (dispatch: ReturnType<typeof vi.fn>) =>
    dispatch.mock.calls
      .filter(([type]) => type === 'ls-grid-data-changed')
      .map(([, d]) => d.result);

  it('is sent however the rows were changed, once for changes made together', async () => {
    let context!: ModuleContext<Row>;
    const { controller, api, dispatch } = create({
      modules: [{ id: 'mine', init: (given) => void (context = given) }],
    });
    await Promise.resolve();
    expect(sent(dispatch)).toHaveLength(1);

    context.store.applyTransaction({ update: [{ ...rows[0]!, price: 9 }] });
    await Promise.resolve();
    expect(sent(dispatch)[1]).toMatchObject({ updated: ['a'], structural: false });

    controller.pipeline.store.setRowData([...rows].reverse());
    await Promise.resolve();
    // The same rows in another order.
    expect(sent(dispatch)[2]).toMatchObject({ added: [], removed: [], structural: true });

    api.applyTransaction({ remove: ['a'] });
    api.applyTransaction({ add: [{ id: 'c', name: 'Tonic', price: 3 }] });
    await Promise.resolve();
    expect(sent(dispatch)).toHaveLength(4);
    expect(sent(dispatch)[3]).toMatchObject({ added: ['c'], removed: ['a'] });
  });

  it('is sent for more rows than a function takes arguments', async () => {
    const { api, dispatch } = create();
    await Promise.resolve();
    dispatch.mockClear();

    api.setRowData(
      Array.from({ length: 300_000 }, (_, i) => ({ id: `r${i}`, name: 'Lime', price: i })),
    );
    await Promise.resolve();
    expect(sent(dispatch)[0].added).toHaveLength(300_000);
  });
});
