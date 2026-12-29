import type { ReadableSignal } from '../reactive/index.js';

/**
 * A row as the store holds it: an id and the consumer's data object.
 *
 * Deliberately free of hierarchy vocabulary. There is no `parentId`, `level`,
 * `childIds` or `isExpanded` here — that language belongs to the tree module, and
 * keeping it out of core is what lets a grid run with no tree module at all.
 */
export interface RowNode<TData = unknown> {
  readonly id: string;
  readonly data: TData;
}

export interface RowTransaction<TData = unknown> {
  /** Rows to add. One whose id is already there replaces that row. */
  readonly add?: readonly TData[];
  /** Rows to replace, each a whole new object. Ids not in the grid are ignored. */
  readonly update?: readonly TData[];
  /** Ids of rows to remove. */
  readonly remove?: readonly string[];
}

/**
 * What a transaction actually changed.
 *
 * `structural` is the important bit: it distinguishes "the set or order of rows
 * changed, re-run the projection and layout" from "some values changed, just let
 * the bound cells re-render". Price ticks are the second kind, and treating them
 * as the first is what makes naive grids drop frames.
 */
export interface TransactionResult {
  /** Ids of the rows added. */
  readonly added: readonly string[];
  /** Ids of the rows replaced. */
  readonly updated: readonly string[];
  /** Ids of the rows removed. */
  readonly removed: readonly string[];
  /** Whether rows were added, removed or all replaced, rather than only changed. */
  readonly structural: boolean;
  /**
   * Data keys whose values changed across all updated rows, or `'*'` when a row's
   * data was not a plain object. Projection stages match this against their
   * declared dependencies so a price tick re-runs the sort only when price is an
   * active sort key.
   */
  readonly fieldsChanged: ReadonlySet<string>;
}

/** The rows a grid was given, as a module sees them. */
export interface GridStore<TData = unknown> {
  /**
   * Every row, in the order given. The same list until rows are added, removed or
   * all replaced, so after an update `getRow` has the newer data.
   */
  readonly rows: ReadableSignal<readonly RowNode<TData>[]>;
  /** A row's data. */
  getRow(id: string): TData | undefined;
  /** A row's id and data. */
  getRowNode(id: string): RowNode<TData> | undefined;
  /** Whether there is such a row. */
  has(id: string): boolean;
  /** Adds, updates and removes rows, as `api.applyTransaction` does. */
  applyTransaction(transaction: RowTransaction<TData>): TransactionResult;
  /** Calls back after rows change, once for all the changes made together. Returns a function that stops it. */
  subscribe(listener: (result: TransactionResult) => void): () => void;
}
