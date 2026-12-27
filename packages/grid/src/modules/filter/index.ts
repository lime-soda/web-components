export { FilterModule } from './filter-module.js';
export type { RowFilter } from './filter-module.js';

import type { RowFilter } from './filter-module.js';

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** Which rows to show. Unset, or null, shows them all. */
    filter?: RowFilter<TData> | null;
  }
}

declare module '../../index.js' {
  interface GridApi<TData> {
    /** The filter, or null when every row is shown. */
    getFilter(): RowFilter<TData> | null;
    /**
     * Shows only the rows the test accepts, or every row when given null.
     *
     * The test runs again when rows change. If it reads something else that has
     * changed, call `refresh()`.
     */
    setFilter(filter: RowFilter<TData> | null): void;
  }
}

/** The detail of `ls-grid-filter-changed`. */
export interface FilterChangedDetail {
  /** Whether a filter is now set. */
  active: boolean;
}

declare module '../../index.js' {
  interface GridEventMap {
    'ls-grid-filter-changed': CustomEvent<FilterChangedDetail>;
  }
}
