export { FilterModule } from './filter-module.js';
export type { RowFilter } from './filter-module.js';

import type { RowFilter } from './filter-module.js';

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** Which rows to show. Unset, or null, shows them all. */
    filter?: RowFilter<TData> | null;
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
