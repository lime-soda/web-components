export { FilterModule } from './filter-module.js';
export type { RowFilter } from './filter-module.js';

import type { RowFilter } from './filter-module.js';

/** The detail of `ls-grid-filter-changed`. */
export interface FilterChangedDetail {
  /** Whether a filter is now set. */
  active: boolean;
}

/** What importing this module adds. Without the import it does not exist, and does not type-check. */
declare module '../../index.js' {
  interface GridOptions<TData> {
    /** Which rows to show. Unset, or null, shows them all. */
    filter?: RowFilter<TData> | null;
  }

  interface GridEventMap {
    'ls-grid-filter-changed': CustomEvent<FilterChangedDetail>;
  }
}
