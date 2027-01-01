import type { SelectionModuleOptions, SelectionState } from './selection-module.js';

export { SelectionModule } from './selection-module.js';
export type {
  SelectionLabels,
  SelectionMode,
  SelectionModuleOptions,
  SelectionState,
} from './selection-module.js';
export type {
  SelectionHost,
  SelectionMembership,
  SelectionMembershipProvider,
} from './membership.js';

/** Selecting rows from code, as `api.selection`. */
export interface SelectionApi {
  /** Ids of the selected rows, in the order they were selected. */
  getRowIds(): readonly string[];
  /** How many rows are selected. */
  getCount(): number;
  /** Whether a row is selected. A heading is only when every row it stands for is. */
  isSelected(rowId: string): boolean;
  /**
   * What the row's checkbox shows: `checked`, `indeterminate` or `unchecked`.
   *
   * Only ever 'indeterminate' with a membership module installed, since a
   * flat row is either selected or it is not.
   */
  getRowState(rowId: string): SelectionState;
  /** Selects or deselects a row, or several as one change. */
  setSelected(rowIds: string | readonly string[], selected: boolean): void;
  /** Selects the row if it is not selected, and deselects it if it is. */
  toggle(rowId: string): void;
  /** Selects every row the grid shows, so not those that are filtered out. */
  selectAll(): void;
  /** Deselects every row. */
  clear(): void;
}

/** The detail of `ls-grid-selection-changed`. */
export interface SelectionChangedDetail {
  /** Ids of the selected rows, in the order they were selected. */
  selected: readonly string[];
  /** How many, so a listener need not measure the array to show a count. */
  count: number;
}

/** What importing this module adds. Without the import it does not exist, and does not type-check. */
declare module '../../index.js' {
  interface GridState {
    /** The selected row ids. */
    selection?: string[];
  }

  interface GridApi<TData> {
    /** Selecting rows from code. */
    readonly selection: SelectionApi;
  }

  interface GridOptions<TData> {
    /** How rows are selected. Which rows are is set with `api.selection.setSelected`. */
    selection?: SelectionModuleOptions;
  }

  interface GridEventMap {
    'ls-grid-selection-changed': CustomEvent<SelectionChangedDetail>;
  }
}
