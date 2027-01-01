import type { CSSResultGroup, TemplateResult } from 'lit';
import type { GridApi } from '../index.js';
import type { ColumnDefs, ResolvedColumn } from '../columns/types.js';
import type { DisplayRow } from '../layout/types.js';
import type { ReadableSignal } from '../reactive/index.js';
import type { GridFocus } from '../controller/focus-controller.js';
import type { ProjectionStage } from '../projection/types.js';
import type { GridStore, RowNode } from '../store/types.js';

/**
 * How assistive technology should read the grid.
 *
 * `treegrid` when rows sit inside other rows, which only a module that builds a
 * hierarchy can know. Core cannot infer it without reading a convention it does
 * not own, which is the mistake every other seam here exists to avoid.
 */
export type GridRole = 'grid' | 'treegrid';

/** Finds a row's data by its id. */
export type GetRowNode<TData = unknown> = (id: string) => RowNode<TData> | undefined;

/** What a module is handed at init. Its whole view of the grid. */
export interface ModuleContext<TData = unknown> {
  /** The grid's api, with the methods of the other modules. */
  readonly api: GridApi<TData>;
  /** The rows the grid was given, and their data. */
  readonly store: GridStore<TData>;
  /** The rows the grid shows, in order: filtered, sorted and grouped by the modules. */
  readonly rows: ReadableSignal<readonly DisplayRow[]>;
  /** Registers a projection stage. Removed automatically when the module is destroyed. */
  addStage(stage: ProjectionStage<TData>): void;
  /** Re-runs the projection, and repaints. Call after the module's own config changes. */
  invalidate(): void;
  /**
   * Repaints module-contributed headers, cells and rows without re-running the
   * projection. For presentation-only state such as an open filter popover.
   */
  requestRender(): void;
  /** Focus position and traversal. Core owns the mechanics; modules bind keys to them. */
  readonly focus: GridFocus;
  /** Resolved columns, including any contributed by modules. */
  getColumns(): readonly ResolvedColumn<TData>[];
  /** Another module, by its id. */
  getModule<T extends GridModule<TData>>(id: string): T | undefined;
  /**
   * Every registered module, for finding the ones that provide a capability
   * rather than the one with a known id.
   *
   * A module declares what it can do; whoever needs that capability looks for
   * it. The alternative — modules reaching into each other to install
   * behaviour — makes the result depend on registration order and leaves no
   * single place to notice two modules claiming the same job.
   */
  getModules(): readonly GridModule<TData>[];
  /**
   * Listens on the grid, until the module is destroyed.
   *
   * To any event that reaches it: those of the mouse and the keyboard, and the
   * grid's own. `api.getCellFromEvent` says which cell one happened in.
   */
  listen<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
  ): void;
  /** Sends an event from the grid. */
  dispatch(type: string, detail: unknown): void;
  /** Something to do when the module is destroyed. */
  addTeardown(fn: () => void): void;
}

export interface CellContext<TData = unknown> {
  readonly row: DisplayRow;
  readonly node: RowNode<TData> | undefined;
  readonly column: ResolvedColumn<TData>;
  readonly value: unknown;
}

/** The cell that an event happened in. */
export interface EventCell<TData = unknown> {
  /** The row as the grid shows it. Its `rowId` is the id for the api. */
  readonly row: DisplayRow;
  /** The row's id and data. */
  readonly node: RowNode<TData> | undefined;
  /** The column it is in. */
  readonly column: ResolvedColumn<TData>;
  /** What the cell holds, before it is formatted. */
  readonly value: unknown;
  /** The cell's element, to put a menu or a tooltip beside. Scrolling may give it to another row. */
  readonly element: HTMLElement;
}

export interface RowContextInfo<TData = unknown> {
  readonly row: DisplayRow;
  readonly node: RowNode<TData> | undefined;
}

export interface HeaderSlotContext<TData = unknown> {
  readonly column: ResolvedColumn<TData>;
}

/**
 * Presentation a module contributes to a cell without owning its DOM.
 *
 * Keeping modules to classes, parts and bracketing content — rather than letting
 * them render the cell — is what allows several modules to decorate the same cell
 * without fighting. The tree module's expander and the selection module's checkbox
 * coexist in one cell precisely because neither replaces it.
 */
export interface CellDecoration {
  /** Classes for the cell, for the module's own `styles`. */
  readonly classes?: readonly string[];
  /** Attributes for the cell. */
  readonly attributes?: Readonly<Record<string, string>>;
  /**
   * CSS custom properties set on the cell.
   *
   * The supported way to pass a per-cell *value* — a depth, a ratio — into a
   * module's stylesheet. Keys must start with `--`; anything else is rejected,
   * since this is not a route for arbitrary inline declarations.
   */
  readonly customProperties?: Readonly<Record<string, string>>;
  /** Rendered before the cell's own content. */
  readonly prefix?: TemplateResult;
  /** Rendered after the cell's own content. */
  readonly suffix?: TemplateResult;
  /**
   * Called with the cell element after it has updated.
   *
   * The escape hatch for effects that are not expressible as markup — running a
   * Web Animation, measuring, moving focus. Everything declarative should use the
   * fields above instead; this exists because a value-change flash has to be
   * imperative to retrigger reliably.
   */
  readonly onRendered?: (cell: HTMLElement) => void;
}

export interface RowDecoration {
  readonly classes?: readonly string[];
  readonly attributes?: Readonly<Record<string, string>>;
  /** CSS custom properties set on every cell in the row. Keys must start with `--`. */
  readonly cellCustomProperties?: Readonly<Record<string, string>>;
  /**
   * Classes applied to every cell in the row rather than to the row element.
   *
   * A row is `display: contents` so it has no box of its own to paint — its cells
   * are the grid items. Anything visual therefore has to reach them.
   */
  readonly cellClasses?: readonly string[];
}

/**
 * Presentation and activation a module contributes to a column header.
 *
 * `onActivate` exists because a trader expects to click anywhere on a header to
 * sort it, not to hit a small icon. Core binds click, Enter and Space to it
 * without knowing what activation means — sorting is the sort module's idea.
 */
export interface HeaderDecoration {
  readonly classes?: readonly string[];
  readonly attributes?: Readonly<Record<string, string>>;
  /**
   * CSS custom properties set on the header cell.
   *
   * The same contract as `CellDecoration.customProperties`, and here for the
   * same reason: a header often has to line up with the cells beneath it to the
   * pixel, and a measurement cannot be spelled as a class.
   */
  readonly customProperties?: Readonly<Record<string, string>>;
  readonly onActivate?: (event: Event) => void;
}

/**
 * An additive feature.
 *
 * The rule that makes modularity real: no core component may import a module.
 * Features reach the DOM only through the hooks below, so core renders a grid with
 * no knowledge of what is installed, and a grid with nothing installed still works.
 */
export interface GridModule<TData = unknown, TState = unknown> {
  /**
   * What the module is called. Its option, its methods and its saved state all go by it.
   *
   * A module `sort` is configured under `sort` in the grid options, has its methods
   * on `api.sort` and its state at `getState().sort`. So no other module in the grid
   * can have the same, and nor can a grid option or a method of the grid's own.
   */
  readonly id: string;
  /** Ids of modules that must be registered first. */
  readonly dependsOn?: readonly string[];

  /**
   * Takes the module's option: once before `init`, and again when it is given another.
   *
   * It is the value under the module's `id` in the grid options, or the one given to
   * `api.setOption`. A module without this has no option, and setting one throws.
   */
  configure?(value: unknown): void;

  /** Called when the grid is made, and again if it is put back in the page after being taken out. Keep the context to use later. */
  init?(ctx: ModuleContext<TData>): void;
  /**
   * Called when the grid is taken out of the page: stop timers and close connections.
   *
   * `init` is called again if it is put back, so keep what the reader has done.
   */
  destroy?(): void;

  /**
   * Stylesheets for the DOM this module contributes.
   *
   * A module's markup renders inside a cell's or header's shadow root, where the
   * page's CSS cannot reach it. Declaring styles here gets them adopted into
   * those roots, which is what lets a module contribute an expander or a
   * checkbox without a single inline style — and lets a consumer restyle it
   * through the same custom properties as everything else.
   */
  readonly styles?: CSSResultGroup;

  /**
   * `part` names this module puts on markup it renders.
   *
   * Declared rather than discovered, because the elements that have to forward
   * them across their shadow boundaries render before any module markup exists.
   * A part left undeclared still renders — it simply cannot be reached from
   * page CSS, which is the failure this list exists to prevent.
   */
  readonly parts?: readonly string[];

  /** Columns the module owns, such as selection's checkbox column. */
  provideColumns?(): ColumnDefs<TData>;
  /**
   * Rewrites the resolved columns, after every module has contributed its own.
   *
   * Where `provideColumns` adds a column, this changes the ones already there:
   * their order, their widths, which of them there are. It runs on the resolved
   * list rather than the definitions so a module sees the concrete width the
   * layout will use, not an optional one it would have to default itself.
   *
   * Modules run in registration order and each sees the previous one's output,
   * so two modules rewriting the same property is last-wins rather than a
   * conflict. Returning the input unchanged is free — the signal only
   * recomputes when the registry version or the options change.
   */
  transformColumns?(columns: readonly ResolvedColumn<TData>[]): readonly ResolvedColumn<TData>[];
  /** Something to draw after a heading's text. */
  headerSlot?(ctx: HeaderSlotContext<TData>): TemplateResult | null;
  /** Classes and attributes for a heading, and what pressing it does. */
  headerDecorator?(ctx: HeaderSlotContext<TData>): HeaderDecoration | null;
  /** Classes and attributes for a cell, and what to draw around its content. */
  cellDecorator?(ctx: CellContext<TData>): CellDecoration | null;
  /**
   * Takes over a cell's content, for the one cell being edited.
   *
   * The exception to `cellDecorator`, and deliberately a separate hook rather
   * than a field on `CellDecoration`. Decoration brackets a cell's content so
   * that several modules can contribute to the same cell without fighting —
   * the tree's expander and selection's checkbox coexist precisely because
   * neither replaces anything. Replacement cannot work that way: two modules
   * putting an editor in one cell is not a layout to reconcile, it is a
   * mistake, and the shape of the hook should say so.
   *
   * So at most one module may claim a cell. The first to claim it wins, and
   * core does not arbitrate beyond that — a second module returning markup for
   * a cell someone else has taken is a bug in the pair of them.
   *
   * Returning null for every cell, which is the normal case, costs a call and
   * nothing else.
   */
  cellContent?(ctx: CellContext<TData>): TemplateResult | null;
  /** Classes and attributes for a row. */
  rowDecorator?(ctx: RowContextInfo<TData>): RowDecoration | null;
  /**
   * Handles a key pressed inside the grid. Return true when handled, which
   * stops later modules seeing it and prevents the browser default.
   *
   * Modules are asked in the order they are listed, and the grid's own keys come last.
   */
  onKeyDown?(event: KeyboardEvent): boolean;
  /**
   * What this module can tell the others.
   *
   * A module that needs one of these asks every module that has it, through
   * `context.getModules()`, and never for a module by name. So a module of your
   * own can stand in for a built-in one, or feed it.
   */

  /** How the grid is announced. At most one installed module may say. */
  provideGridRole?(): GridRole;
  /** Whether more than one thing can be selected at a time. */
  provideMultiSelection?(): boolean;
  /** The selected rows, in the order they were selected. */
  provideSelectedRowIds?(): readonly string[];
  /** Puts any list of rows in the order the grid shows them. */
  provideRowSort?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[];
  /** Drops from any list of rows the ones the grid is hiding. */
  provideRowFilter?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[];

  /**
   * The module's methods, which become `api.<id>`.
   *
   * Asked for once, before `init`. Settings do not belong here, as `api.getOption`
   * and `api.setOption` are the same for every module.
   */
  provideApi?(): object;

  /** What to save. It is under the module's `id` in `api.getState()`. */
  getState?(): TState;
  /** Takes back what `getState` gave. */
  setState?(state: TState): void;
}
