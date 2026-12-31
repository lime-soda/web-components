import { describe, expect, it, vi } from 'vite-plus/test';
import { GridController } from '../../controller/grid-controller.js';
import type { GridOptions } from '../../controller/grid-controller.js';
import '../../layouts.js';
import { SortModule } from '../sort/index.js';
import { TreeModule } from '../tree/index.js';
import { FilterModule } from './index.js';
import { withOptions } from '../../testing/with-options.js';

interface Quote {
  id: string;
  parentId: string | null;
  price: number;
  size: number;
}

const quote = (id: string, price = 100, parentId: string | null = null): Quote => ({
  id,
  parentId,
  price,
  size: 1,
});

const setup = (rows: Quote[], options: Partial<GridOptions<Quote>> = {}) => {
  const dispatch = vi.fn();
  const controller = new GridController<Quote>(
    { columns: [{ field: 'price', width: 100 }], modules: [new FilterModule<Quote>()], ...options },
    dispatch,
  );
  controller.api.setRowData(rows);
  dispatch.mockClear();
  return { controller, api: controller.api, dispatch };
};

const shown = (controller: GridController<Quote>) =>
  controller.pipeline.projector.rows.get().map((row) => row.rowId);

const cheap = (row: Quote) => row.price < 100;

describe('FilterModule', () => {
  it('shows every row until a filter is set', () => {
    const { controller, api } = setup([quote('a'), quote('b', 90)]);

    expect(shown(controller)).toEqual(['a', 'b']);
    expect(api.getOption('filter')).toBeUndefined();
  });

  it('takes a filter from the config', () => {
    const { controller, api } = setup([quote('a'), quote('b', 90)], { filter: cheap });

    expect(shown(controller)).toEqual(['b']);
    expect(api.getOption('filter')).toBe(cheap);
  });

  it('takes one from the api, and null to clear it', () => {
    const { controller, api } = setup([quote('a'), quote('b', 90)]);

    api.setOption('filter', cheap);
    expect(shown(controller)).toEqual(['b']);

    api.setOption('filter', null);
    expect(shown(controller)).toEqual(['a', 'b']);
  });

  it('follows the config when it changes', () => {
    const { controller } = setup([quote('a'), quote('b', 90)], { filter: cheap });

    controller.setOptions({ filter: (row) => row.id === 'a' });
    expect(shown(controller)).toEqual(['a']);

    controller.setOptions({ filter: null });
    expect(shown(controller)).toEqual(['a', 'b']);
  });

  it('keeps what the api set when something else in the config changes', () => {
    const { controller, api } = setup([quote('a'), quote('b', 90)], { filter: null });
    api.setOption('filter', cheap);

    controller.setOptions({ filter: null, rowHeight: 40 });

    expect(shown(controller)).toEqual(['b']);
  });

  it('tests a row again when it ticks', () => {
    const { controller, api } = setup([quote('a'), quote('b', 90)], { filter: cheap });

    api.applyTransaction({ update: [quote('a', 80)] });

    expect(shown(controller)).toEqual(['a', 'b']);
  });

  it('tests again on refresh, for a filter that reads something outside the row', () => {
    let limit = 100;
    const { controller, api } = setup([quote('a'), quote('b', 90)], {
      filter: (row) => row.price < limit,
    });
    expect(shown(controller)).toEqual(['b']);

    limit = 200;
    api.refresh();

    expect(shown(controller)).toEqual(['a', 'b']);
  });

  it('keeps the ancestors of a row it kept', () => {
    const tree = withOptions(new TreeModule<Quote>(), {
      getParentId: (row) => row.parentId,
      defaultExpanded: true,
    });
    const { controller } = setup(
      [quote('group'), quote('a', 100, 'group'), quote('b', 90, 'group')],
      {
        modules: [new FilterModule<Quote>(), tree],
        filter: cheap,
      },
    );

    expect(shown(controller)).toEqual(['group', 'b']);
  });

  it('says when it changes, and only then', () => {
    const { api, dispatch } = setup([quote('a')]);

    api.setOption('filter', cheap);
    api.setOption('filter', cheap);
    api.setOption('filter', null);

    expect(dispatch.mock.calls).toEqual([
      ['ls-grid-filter-changed', { active: true }],
      ['ls-grid-filter-changed', { active: false }],
    ]);
  });

  it('leaves a function out of the saved state', () => {
    const { api } = setup([quote('a')], {
      modules: [new FilterModule<Quote>(), new SortModule<Quote>()],
      filter: cheap,
    });

    expect(Object.keys(api.getState())).toEqual(['sort']);
  });

  it('looks again at a row replaced through add', () => {
    const { controller, api } = setup([quote('a', 90), quote('b', 90)], { filter: cheap });

    api.applyTransaction({ add: [quote('a', 200)] });
    controller.pipeline.store.flushSync();

    expect(shown(controller)).toEqual(['b']);
  });
});
