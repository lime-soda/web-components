// Element classes, types and helpers — and nothing else. This entry has no
// side effects: it registers no elements and provides no layout, so importing a
// type or subclassing an element cannot put a grid in the custom element
// registry as a consequence.
//
// A grid comes from one of the entry points that provides one:
//   ls-grid/layouts  both layouts, switchable at runtime
//   ls-grid/flow    the horizontal layout alone
//   ls-grid/stack   the vertical layout alone
import type { CoreGridApi } from './api/types.js';
import type { DataChangedDetail, GRID_EVENTS, GridReadyDetail } from './api/events.js';
import type {
  CellContext,
  CellFormatContext,
  CellRendererFn,
  CellValueContext,
  ColumnAlign,
  ColumnValueType,
} from './columns/types.js';
import type { CoreGridOptions } from './controller/grid-controller.js';

export { defineElements, defineElement, ELEMENTS } from './define-elements.js';

export { Grid } from './components/grid.js';
export { GridInstance } from './components/instance.js';
export { GridRow } from './components/row.js';
export { GridCell } from './components/cell.js';
export { GridHeaderCell } from './components/header-cell.js';
export { CellRendererElement } from './components/cell-renderer-element.js';

// Contexts — how a custom cell renderer reaches its row and column.
export {
  gridContext,
  instanceContext,
  rowContext,
  columnContext,
  RowContextValue,
} from './context/index.js';

// Controller and options.
export { GridController } from './controller/grid-controller.js';
export type { LayoutMode } from './controller/grid-controller.js';
export type { GridLabels } from './labels.js';
export type { KeyboardOptions, SkipRowParams } from './controller/keyboard-navigation.js';

// Focus, which a module reads and moves through `context.focus`.
export { FocusController } from './controller/focus-controller.js';
export type { CellPosition, FocusEdge, FocusSection } from './controller/focus-controller.js';

// Columns.
export { resolveColumns, getCellValue, formatCellValue } from './columns/resolve-columns.js';
export type {
  ColumnAlign,
  ColumnValueType,
  ColumnDefs,
  ResolvedColumn,
  ColumnResolutionOptions,
  CellRendererFn,
  CellValueContext,
  CellFormatContext,
} from './columns/types.js';

// Data.
export { RowStore } from './store/row-store.js';
export type { RowNode, RowTransaction, TransactionResult } from './store/types.js';

// Layout. The classes are here; which of them a grid can actually use follows
// from the entry point that registered it.
export { registerLayoutEngine, createLayoutEngine } from './layout/engine-registry.js';
export { FlowLayoutEngine } from './layout/flow-layout-engine.js';
export { StackLayoutEngine } from './layout/stack-layout-engine.js';
export type {
  DisplayRow,
  LayoutEngine,
  LayoutInstance,
  LayoutResult,
  ViewportMetrics,
} from './layout/types.js';

// Projection — the seam modules plug into.
export { RowProjector } from './projection/row-projector.js';
export { PHASE_ORDER } from './projection/types.js';
export type { ProjectionStage, StageContext, StagePhase } from './projection/types.js';

// Modules.
export { ModuleRegistry } from './modules/module-registry.js';
export type {
  GridModule,
  ModuleContext,
  CellContext,
  CellDecoration,
  RowContextInfo,
  RowDecoration,
  HeaderSlotContext,
  HeaderDecoration,
  GridRole,
  GetRowNode,
} from './modules/types.js';

// Pipeline and virtualisation.
export { GridPipeline } from './pipeline/grid-pipeline.js';
export { InstanceVirtualizer } from './virtualize/instance-virtualizer.js';

// API and events.
export { GRID_EVENTS } from './api/events.js';
export type { GridReadyDetail, DataChangedDetail } from './api/events.js';

// Reactivity — exported so modules and renderers can hold their own signals.
export { signal, computed, SignalWatcher } from './reactive/index.js';
export type { ReadableSignal, WritableSignal } from './reactive/index.js';

/*
 * What a module can add to.
 *
 * Declared in this file and not passed on from another. TypeScript adds to an
 * interface that is re-exported by copying it, so a module that wrote
 * `declare module '@lime-soda/grid'` would add to one copy and the built-in
 * modules to another, and which one an application saw would depend on the order
 * of its imports.
 */

/** What a grid is given. Installing a module adds the option it reads. */
export interface GridOptions<TData = unknown> extends CoreGridOptions<TData> {}

/**
 * The imperative surface of a grid.
 *
 * Core keeps only what every grid needs. Modules add their own methods by
 * declaration merging, so `api.expandAll()` type-checks exactly when the tree
 * module is imported and not otherwise.
 *
 * @example
 * ```ts
 * declare module '@lime-soda/grid' {
 *   interface GridApi<TData> {
 *     expandAll(): void;
 *   }
 * }
 * ```
 */
export interface GridApi<TData = unknown> extends CoreGridApi<TData> {}

/**
 * The persisted shape of a grid, assembled from the modules installed.
 *
 * Empty in core, because core has no state to save: a module contributes its
 * slice by augmenting this, the same way it contributes API methods and column
 * options. Import `ls-grid/sort` and `state.sort` exists and is typed;
 * without it, reading `state.sort` does not compile.
 *
 * Every slice is optional. State saved by a grid with more modules than the one
 * restoring it is still valid — the extra slices are simply not claimed.
 */
export interface GridState {}

/**
 * Event names to detail types.
 *
 * Modules augment this the same way they augment {@link GridApi}, so
 * `addEventListener` infers `detail` for module events only when that module is
 * imported.
 */
export interface GridEventMap {
  [GRID_EVENTS.READY]: CustomEvent<GridReadyDetail>;
  [GRID_EVENTS.DATA_CHANGED]: CustomEvent<DataChangedDetail>;
}

/** A column, as an application describes it. */
export interface ColumnDef<TData = unknown, TValue = unknown> {
  /** Names the column in the api and in events. Defaults to `field`. */
  colId?: string;
  /**
   * Id of the module that contributed this column, stamped by the registry.
   *
   * @internal
   * Not for consumers to set. It lets a module tell a data column from another
   * module's furniture — the tree module puts its expander on the first column
   * the application declared, rather than on the selection module's checkbox.
   */
  readonly providedBy?: string;
  /** Property name, or a dot path such as `quote.bid.price`. */
  field?: string;
  /** The heading. Defaults to `field`, written as words. */
  headerName?: string;
  /** Fixed width in px. Mutually exclusive with `flex`; `width` wins if both are set. */
  width?: number;
  /** Lower bound. Applies to a fixed width, and to a flexible column's track. */
  minWidth?: number;
  /**
   * Share of the leftover space, as a CSS `fr`.
   *
   * Only the stack layout can honour this: a flow instance is a fixed-width block
   * whose width is the sum of its columns, so there is no leftover for a fraction
   * to divide. A flexible column falls back to `width` there.
   *
   * A column with neither `width` nor `flex` is flexible with a share of 1, so a
   * grid of undeclared columns fills its container evenly.
   */
  flex?: number;
  /**
   * What the column holds. Defaults to `text`, which changes nothing.
   *
   * Declaring it aligns the column and gives it a default reading — a number
   * to the right with its thousands separators, a date as the reader's locale
   * writes one. A `valueFormatter` still wins: the default is what to do when
   * nobody said.
   */
  valueType?: ColumnValueType;
  /**
   * Which edge the content sits against, overriding the value type's choice.
   *
   * For the cases the type cannot know: an identifier held as a number that
   * should read as a label, a status column centred to break up a wall of text.
   */
  align?: ColumnAlign;
  /** Works the value out, for a column that is not simply a field. */
  valueGetter?: (params: CellValueContext<TData>) => TValue;
  /** The value as text. Sorting and flashing still use the value. */
  valueFormatter?: (params: CellFormatContext<TData, TValue>) => string;
  /** A custom element tag name, or a function returning a Lit template. */
  cellRenderer?: string | CellRendererFn<TData, TValue>;
  /** Passed to the renderer element as its `params`. */
  cellRendererParams?: Record<string, unknown>;

  /**
   * How many columns this cell covers, from this one rightwards.
   *
   * Per row, not per column, which is why it takes a context: a group row
   * spanning its heading across the whole grid is the common case, and its
   * children in the same column span nothing. Return 1, or omit it, for the
   * usual one-column cell.
   *
   * The columns covered render no cell of their own, and the grid treats the
   * span as a single stop when navigating — so a value in a covered column is
   * not reachable, and should not be somewhere data hides.
   */
  colSpan?: number | ((context: CellContext<TData, TValue>) => number);
}

declare global {
  // What gives `addEventListener` the type of each event. Global because they
  // bubble, so any element around a grid can be the one listening.
  interface HTMLElementEventMap extends GridEventMap {}
}
