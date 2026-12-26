import type { GridApi, GridEventMap } from '../index.js';
import type { TransactionResult } from '../store/types.js';

export type { GridEventMap };

export const GRID_EVENTS = {
  READY: 'ls-grid-ready',
  DATA_CHANGED: 'ls-grid-data-changed',
  LAYOUT_CHANGED: 'ls-grid-layout-changed',
} as const;

export interface GridReadyDetail<TData = unknown> {
  api: GridApi<TData>;
}

export interface DataChangedDetail {
  result: TransactionResult;
}

export interface LayoutChangedDetail {
  instanceCount: number;
  truncated: boolean;
}
