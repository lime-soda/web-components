export { SortModule, compareValues } from './sort-module.js';
export type {
  SortDirection,
  SortModelEntry,
  SortModuleOptions,
  ComparatorParams,
} from './sort-module.js';

import type {
  ComparatorParams,
  SortDirection,
  SortModelEntry,
  SortModuleOptions,
} from './sort-module.js';

/** Column options this module adds. They exist only when it is imported. */
declare module '../../index.js' {
  interface ColumnDef<TData, TValue> {
    /** Set false to make a column unsortable. */
    sortable?: boolean;
    /** Orders two values, as `Array.prototype.sort` does. Defaults to one for the value's type. */
    comparator?: (
      a: TValue | undefined,
      b: TValue | undefined,
      params: ComparatorParams<TData>,
    ) => number;
    /** Sorts by this column to begin with. */
    initialSort?: SortDirection;
  }
}

declare module '../../index.js' {
  interface GridState {
    /** The active sort, in priority order. */
    sort?: SortModelEntry[];
  }

  interface GridApi<TData> {
    /** The sort settings. */
    getSort(): Readonly<SortModuleOptions>;
    /** Replaces the settings, as `sort` in the grid options does. */
    setSort(options: SortModuleOptions): void;
    /** The columns sorted by, first one first. */
    getSortModel(): readonly SortModelEntry[];
    /** Sorts by these columns, first one first. */
    setSortModel(model: readonly SortModelEntry[]): void;
    /** Goes back to the order the rows were given in. */
    clearSort(): void;
    /** Re-sorts against current values, leaving the sort model as it is. */
    refreshSort(): void;
  }
}

/** The detail of `ls-grid-sort-changed`. */
export interface SortChangedDetail {
  /** The active sort, in priority order. Empty when nothing is sorted. */
  model: readonly SortModelEntry[];
}

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** How sorting behaves. What is sorted is set with `setSortModel`. */
    sort?: SortModuleOptions;
  }
}

declare module '../../index.js' {
  interface GridEventMap {
    'ls-grid-sort-changed': CustomEvent<SortChangedDetail>;
  }
}
