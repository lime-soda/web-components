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
declare module '../../columns/types.js' {
  interface ColumnDef<TData, TValue> {
    /** Set false to make a column unsortable. */
    sortable?: boolean;
    comparator?: (
      a: TValue | undefined,
      b: TValue | undefined,
      params: ComparatorParams<TData>,
    ) => number;
    initialSort?: SortDirection;
  }
}

declare module '../../api/types.js' {
  interface GridState {
    /** The active sort, in priority order. */
    sort?: SortModelEntry[];
  }

  interface GridApi<TData> {
    getSort(): Readonly<SortModuleOptions>;
    /** Replaces the settings, as `sort` in the grid options does. */
    setSort(options: SortModuleOptions): void;
    getSortModel(): readonly SortModelEntry[];
    setSortModel(model: readonly SortModelEntry[]): void;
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

declare module '../../controller/grid-controller.js' {
  interface GridOptions<TData> {
    /** How sorting behaves. What is sorted is set with `setSortModel`. */
    sort?: SortModuleOptions;
  }
}
