import type { GridApi, GridOptions, GridState } from '../index.js';
import type { CoreGridOptions } from '../controller/grid-controller.js';
import type { ColumnDefs, ResolvedColumn } from '../columns/types.js';
import type { LayoutResult } from '../layout/types.js';
import type { EventCell, GridModule } from '../modules/types.js';
import type { RowTransaction, TransactionResult } from '../store/types.js';

export type { GridApi, GridState };

/**
 * The options that `api.setOption` takes: `keyboard`, and one for each module imported.
 *
 * The rest describe the grid itself, such as its columns and the height of a row. They
 * are set in `gridOptions`, and the columns with `api.setColumnDefs` as well.
 */
export type FeatureOption = Exclude<keyof GridOptions, Exclude<keyof CoreGridOptions, 'keyboard'>>;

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

  /** The settings of a feature, or undefined where none were given. */
  getOption<K extends FeatureOption>(name: K): GridOptions<TData>[K] | undefined;
  /** Replaces the settings of a feature, as the same key in the grid options does. */
  setOption<K extends FeatureOption>(name: K, value: GridOptions<TData>[K] | undefined): void;

  /** Replaces the columns, which is how to reorder, resize or hide them. */
  setColumnDefs(defs: ColumnDefs<TData>): void;
  /** The columns with their defaults filled in, including any a module added. */
  getColumns(): readonly ResolvedColumn<TData>[];

  /**
   * The cell an event happened in, such as a `click`, a `dblclick` or a `contextmenu`.
   *
   * Undefined for one outside the cells, and once the event has been handled: ask for
   * it in the listener and not after an `await`.
   */
  getCellFromEvent(event: Event): EventCell<TData> | undefined;
  /** The column an event happened in, whether in a cell or on a heading. */
  getColumnFromEvent(event: Event): ResolvedColumn<TData> | undefined;

  /** Which rows are in which block. Mainly for tests. */
  getLayout(): LayoutResult;
  /**
   * Ids of the rows in view, and of the few close to it that are drawn ready.
   *
   * Rows of the grid's data only, each once. None while the grid is hidden or out
   * of the page. `ls-grid-rows-in-view-changed` says when it changes.
   */
  getRowIdsInView(): readonly string[];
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
