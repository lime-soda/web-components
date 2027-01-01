export { SortModule } from './sort-module.js';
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

/** Sorting from code, as `api.sort`. */
export interface SortApi {
  /** The columns sorted by, first one first. */
  getModel(): readonly SortModelEntry[];
  /** Sorts by these columns, first one first. */
  setModel(model: readonly SortModelEntry[]): void;
  /** Goes back to the order the rows were given in. */
  clear(): void;
  /** Sorts again by the values the rows have now. */
  refresh(): void;
}

/** The detail of `ls-grid-sort-changed`. */
export interface SortChangedDetail {
  /** The active sort, in priority order. Empty when nothing is sorted. */
  model: readonly SortModelEntry[];
}

/** What importing this module adds. Without the import it does not exist, and does not type-check. */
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

  interface GridState {
    /** The active sort, in priority order. */
    sort?: SortModelEntry[];
  }

  interface GridApi<TData> {
    /** Sorting from code. */
    readonly sort: SortApi;
  }

  interface GridOptions<TData> {
    /** How sorting behaves. What is sorted is set with `api.sort.setModel`. */
    sort?: SortModuleOptions;
  }

  interface GridEventMap {
    'ls-grid-sort-changed': CustomEvent<SortChangedDetail>;
  }
}
