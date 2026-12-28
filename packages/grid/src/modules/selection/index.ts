import type { SelectionModuleOptions, SelectionState } from './selection-module.js';

export { SelectionModule } from './selection-module.js';
export type {
  SelectionLabels,
  SelectionMode,
  SelectionModuleOptions,
  SelectionState,
} from './selection-module.js';
export { GridSelectionCheckbox } from './selection-checkbox.js';
export { FlatMembership } from './membership.js';
export type {
  SelectionHost,
  SelectionMembership,
  SelectionMembershipProvider,
} from './membership.js';

declare module '../../index.js' {
  interface GridState {
    /** The selected row ids. */
    selection?: string[];
  }

  interface GridApi<TData> {
    /** The selection settings. For the rows, use `getSelectedRows`. */
    getSelection(): Readonly<SelectionModuleOptions>;
    /** Replaces the settings, as `selection` in the grid options does. */
    setSelection(options: SelectionModuleOptions): void;
    /** True only when every id the row stands for is selected. */
    isRowSelected(rowId: string): boolean;
    /**
     * 'checked' | 'indeterminate' | 'unchecked'.
     *
     * Only ever 'indeterminate' with a membership module installed, since a
     * flat row is either selected or it is not.
     */
    getRowSelectionState(rowId: string): SelectionState;
    /** Ids of the selected rows, in the order they were selected. */
    getSelectedRows(): readonly string[];
    /** How many rows are selected. */
    getSelectedCount(): number;
    /** Selects or deselects one row. */
    setRowSelected(rowId: string, selected: boolean): void;
    /** Selects or deselects several rows as one change. */
    setRowsSelected(rowIds: readonly string[], selected: boolean): void;
    /** Selects the row if it is not selected, and deselects it if it is. */
    toggleRowSelected(rowId: string): void;
    /** Selects every row in the current projection, so filters are respected. */
    selectAll(): void;
    /** Deselects every row. */
    clearSelection(): void;
  }
}

/** The detail of `ls-grid-selection-changed`. */
export interface SelectionChangedDetail {
  /** Ids of the selected rows, in the order they were selected. */
  selected: readonly string[];
  /** How many, so a listener need not measure the array to show a count. */
  count: number;
}

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** How rows are selected. Which rows are is set with `setRowSelected`. */
    selection?: SelectionModuleOptions;
  }
}

declare module '../../index.js' {
  interface GridEventMap {
    'ls-grid-selection-changed': CustomEvent<SelectionChangedDetail>;
  }
}
