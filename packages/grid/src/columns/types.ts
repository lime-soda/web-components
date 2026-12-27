import type { ColumnDef } from '../index.js';
import type { TemplateResult } from 'lit';
import type { RowNode } from '../store/types.js';
import type { DisplayRow } from '../layout/types.js';

export type { ColumnDef };

/**
 * What a column function is given, in three tiers.
 *
 * They differ by how much of the grid exists when the function runs, which is
 * not a detail that can be papered over: sort and filter resolve values during
 * projection, deciding which rows there will be and in what order, so at that
 * point no row has been laid out and no `DisplayRow` exists. A single flat
 * context would have to lie about that — either by making `row` optional
 * everywhere, or by handing render-time callers something they cannot trust.
 *
 * Each tier is a superset of the one before, so a function that needs less can
 * be passed where more is available.
 */
export interface CellValueContext<TData = unknown> {
  readonly data: TData;
  readonly node: RowNode<TData>;
  // Deliberately not ResolvedColumn<TData, TValue>. That self-reference put
  // TValue in both an input and an output position, making ColumnDef invariant
  // in it — so a ColumnDef<Quote, number> could not sit in a column array
  // beside its siblings, which is what anyone writing a comparator needs.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- see above
  readonly column: ResolvedColumn<TData, any>;
}

/** Adds the resolved value, for anything that runs after `valueGetter`. */
export interface CellFormatContext<
  TData = unknown,
  TValue = unknown,
> extends CellValueContext<TData> {
  /** Undefined when the field is absent or a dot path did not resolve. */
  readonly value: TValue | undefined;
}

/**
 * Adds the row as laid out, for anything that runs while rendering it.
 *
 * `row` is what makes per-row decisions possible — `meta.hasChildren` for a
 * group row, `meta.depth`, whether this is a repeat at the top of a
 * continuation — so `colSpan` and the cell decorators take this tier.
 */
export interface CellContext<TData = unknown, TValue = unknown> extends CellFormatContext<
  TData,
  TValue
> {
  readonly row: DisplayRow;
}

export type CellRendererFn<TData = unknown, TValue = unknown> = (
  params: CellFormatContext<TData, TValue>,
) => TemplateResult | string;

/**
 * A column as the consumer declares it.
 *
 * Core keeps this deliberately small. Modules add their own properties by
 * declaration merging into this interface — `sortable` and `comparator` arrive
 * with the sort module, `editable` with editing — so importing nothing leaves the
 * type surface minimal, and importing a module makes exactly its options appear.
 *
 * @example
 * ```ts
 * declare module '@lime-soda/grid' {
 *   interface ColumnDef<TData, TValue> {
 *     sortable?: boolean;
 *   }
 * }
 * ```
 */
/**
 * What a column holds.
 *
 * Two things follow from it, and both are wrong often enough by hand to be
 * worth deriving: which edge the value sits against, and how it reads when no
 * formatter says otherwise. A column of prices left-aligned is unreadable at a
 * glance — the digits that matter no longer line up — and it is the sort of
 * thing that gets fixed on the columns someone looked at and missed on the rest.
 */
export type ColumnValueType = 'text' | 'number' | 'date' | 'boolean';

/** Which edge a cell's content sits against. */
export type ColumnAlign = 'start' | 'center' | 'end';

/** A column after defaults and derived values have been applied. */
export interface ResolvedColumn<TData = unknown, TValue = unknown> extends Omit<
  ColumnDef<TData, TValue>,
  'colId' | 'type'
> {
  readonly colId: string;
  readonly headerName: string;
  /**
   * Width in px.
   *
   * Always concrete, because the flow layout engine sums these to size an
   * instance. For a flexible column this is the fallback used where `fr` cannot
   * resolve.
   */
  readonly width: number;
  /** Always concrete: `text` unless the definition said otherwise. */
  readonly valueType: ColumnValueType;
  /** Always concrete: the definition's, or the one its value type implies. */
  readonly align: ColumnAlign;
  /** How the column is sized when the layout can offer leftover space. */
  readonly sizing: 'fixed' | 'flex';
  /** Share of the leftover space. Only meaningful when `sizing` is `flex`. */
  readonly flex: number;
  readonly index: number;
}

export interface ColumnResolutionOptions<TData = unknown> {
  /** Settings every column starts from. A column's own win. */
  defaultColDef?: ColumnDef<TData>;
}

/**
 * A list of column definitions.
 *
 * Each entry may carry its own value type, so a numeric column can declare
 * `ColumnDef<Quote, number>` and get a typed comparator and formatter while
 * sitting in the same array as its siblings.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous by design
export type ColumnDefs<TData = unknown> = readonly ColumnDef<TData, any>[];
