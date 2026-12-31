/**
 * What the types say when no module is imported.
 *
 * A program of its own, as an import anywhere in one adds to the types everywhere in it.
 * Each `@ts-expect-error` fails the check if the line under it is accepted.
 */
import type { GridApi, GridOptions } from '@lime-soda/grid';

interface Quote {
  id: string;
  price: number;
}

declare const api: GridApi<Quote>;

// The grid's own.
api.setOption('keyboard', { instanceJump: false });
export const options: GridOptions<Quote> = { columns: [{ field: 'price' }], rowHeight: 28 };

// @ts-expect-error -- needs @lime-soda/grid/sort
api.sort.clear();
// @ts-expect-error -- needs @lime-soda/grid/tree
api.tree.expandAll();
// @ts-expect-error -- needs @lime-soda/grid/selection
api.selection.clear();
// @ts-expect-error -- needs @lime-soda/grid/edit
api.edit.stop();
// @ts-expect-error -- needs @lime-soda/grid/clipboard
api.clipboard.toCsv();

// @ts-expect-error -- needs @lime-soda/grid/sort
api.setOption('sort', { multiSort: false });
// @ts-expect-error -- needs @lime-soda/grid/filter
api.setOption('filter', null);
// @ts-expect-error -- set in the grid options, and not while the grid runs
api.setOption('rowHeight', 28);

// @ts-expect-error -- needs @lime-soda/grid/sort
export const sorted: GridOptions<Quote> = { columns: [], sort: { multiSort: false } };
// @ts-expect-error -- needs @lime-soda/grid/sort
export const state = api.getState().sort;
