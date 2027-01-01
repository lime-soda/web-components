import type { GridApi, GridEventMap } from '../index.js';
import type { TransactionResult } from '../store/types.js';

export type { GridEventMap };

export const GRID_EVENTS = {
  READY: 'ls-grid-ready',
  DATA_CHANGED: 'ls-grid-data-changed',
  ROWS_IN_VIEW_CHANGED: 'ls-grid-rows-in-view-changed',
} as const;

export interface GridReadyDetail<TData = unknown> {
  api: GridApi<TData>;
}

export interface DataChangedDetail {
  result: TransactionResult;
}

export interface RowsInViewChangedDetail {
  /** Ids of all the rows in view now. */
  readonly rowIds: readonly string[];
  /** Ids of those that were not in view before. */
  readonly entered: readonly string[];
  /** Ids of those that no longer are. */
  readonly left: readonly string[];
}
