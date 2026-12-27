import type { GridApi, GridState } from '../index.js';
import type { KeyboardOptions } from '../controller/keyboard-navigation.js';
import type { ColumnDefs, ResolvedColumn } from '../columns/types.js';
import type { LayoutResult } from '../layout/types.js';
import type { GridModule } from '../modules/types.js';
import type { RowTransaction, TransactionResult } from '../store/types.js';

export type { GridApi, GridState };

/**
 * The methods core itself implements.
 *
 * Split out from {@link GridApi} so that core can build and type-check its own api
 * object without the module augmentations being in scope — when the whole package
 * compiles together, every module's `declare module` block is visible, and core
 * must not be required to implement them.
 */
export interface CoreGridApi<TData = unknown> {
  /** Adds, updates and removes rows. An update replaces the row with the same id. */
  applyTransaction(transaction: RowTransaction<TData>): TransactionResult;
  /** Replaces every row. */
  setRowData(data: readonly TData[]): TransactionResult;
  /** A row's data. */
  getRow(id: string): TData | undefined;
  /** How many rows the grid holds, shown or not. */
  getRowCount(): number;

  /** The keyboard settings. */
  getKeyboard(): Readonly<KeyboardOptions<TData>>;
  /** Replaces the settings, as `keyboard` in the grid options does. */
  setKeyboard(options: KeyboardOptions<TData>): void;

  /** Replaces the columns, which is how to reorder, resize or hide them. */
  setColumnDefs(defs: ColumnDefs<TData>): void;
  /** The columns with their defaults filled in, including any a module added. */
  getColumns(): readonly ResolvedColumn<TData>[];

  /** Which rows are in which block. Mainly for tests. */
  getLayout(): LayoutResult;
  /** Scrolls until the row is in view. */
  scrollToRow(id: string): void;
  /** Filters, sorts and draws again. For when something they read from outside the rows changed. */
  refresh(): void;

  /** An installed module, by its id. */
  getModule<T extends GridModule<TData>>(id: string): T | undefined;
  /**
   * Everything worth persisting, keyed by the module that owns it.
   *
   * Serialisable, so it can go straight to `localStorage` or a user profile
   * and come back through {@link setState}.
   */
  getState(): GridState;
  /**
   * Restores state produced by {@link getState}.
   *
   * A slice belonging to a module that is not installed is ignored rather than
   * being an error, so a saved profile survives a grid that has since dropped a
   * feature — and picks it up again if the feature returns.
   */
  setState(state: GridState): void;
}
