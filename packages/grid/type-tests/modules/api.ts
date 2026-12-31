/** What the types say once modules are imported, one of them written here. */
import type { GridApi } from '@lime-soda/grid';
import type {} from '@lime-soda/grid/filter';
import type {} from '@lime-soda/grid/sort';

interface Quote {
  id: string;
  price: number;
}

interface WatchlistApi {
  add(id: string): void;
}

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    watchlist?: readonly string[];
  }
  interface GridApi<TData> {
    readonly watchlist: WatchlistApi;
  }
}

declare const api: GridApi<Quote>;

api.sort.setModel([{ colId: 'price', direction: 'asc' }]);
api.setOption('sort', { ...api.getOption('sort'), multiSort: false });
// The row is the grid's own.
api.setOption('filter', (row) => row.price > 100);
api.watchlist.add('LIME4');
api.setOption('watchlist', ['LIME4']);

// @ts-expect-error -- no such setting
api.setOption('sort', { multiSrot: false });
// @ts-expect-error -- not what the option holds
api.setOption('watchlist', 'LIME4');
// @ts-expect-error -- a module that is not imported here
api.tree.expandAll();
