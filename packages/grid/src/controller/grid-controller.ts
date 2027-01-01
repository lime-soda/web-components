import type { GridOptions } from '../index.js';
import { GRID_EVENTS, type RowsInViewChangedDetail } from '../api/events.js';
import type { CoreGridApi, FeatureOption, GridApi, GridState } from '../api/types.js';
import { resolveColumns } from '../columns/resolve-columns.js';
import type { ColumnDefs, ColumnResolutionOptions, ResolvedColumn } from '../columns/types.js';
import type { FocusController } from './focus-controller.js';
import { cellFromEvent, columnFromEvent } from './cell-from-event.js';
import { createLayoutEngine } from '../layout/engine-registry.js';
import { DEFAULT_LABELS, type GridLabels } from '../labels.js';
import type { LayoutResult, ViewportMetrics } from '../layout/types.js';
import { type KeyboardOptions, KeyboardNavigation } from './keyboard-navigation.js';
import { sameSettings } from './same-settings.js';
import { ModuleRegistry } from '../modules/module-registry.js';
import type { GridModule } from '../modules/types.js';
import { GridPipeline } from '../pipeline/grid-pipeline.js';
import { type ReadableSignal, type WritableSignal, computed, signal } from '../reactive/index.js';
import type { RowTransaction, TransactionResult } from '../store/types.js';

export type { GridOptions };

export type LayoutMode = 'flow' | 'stack';

/** The options core reads. Each module adds a key of its own to `GridOptions`. */
export interface CoreGridOptions<TData = unknown> extends ColumnResolutionOptions<TData> {
  /** The columns, in the order they are shown. */
  columns: ColumnDefs<TData>;
  /** A row's id. Unset, it is the row's own `id`, and a row without one throws. */
  getRowId?: (data: TData) => string;
  /** The features to add. Each is imported from its own entry point. */
  modules?: readonly GridModule<TData>[];
  /** `flow` fills the height and then starts another block beside it. `stack` scrolls down. */
  layout?: LayoutMode;
  /** Height of a row, in px. 24 unless set. */
  rowHeight?: number;
  /** Height of the headings, in px. 24 unless set. */
  headerHeight?: number;
  /** Space between the blocks of the `flow` layout, in px. 8 unless set. */
  instanceGap?: number;
  /** The most blocks the `flow` layout makes. Rows past the last are not shown, and are counted beside it. */
  maxInstances?: number;
  /** How the keyboard moves between cells. */
  keyboard?: KeyboardOptions<TData>;
  /** The grid's name, read out by screen readers. An `aria-label` on the element does the same. */
  ariaLabel?: string;
  /** The words the grid uses, for another language. Those left out stay in English. */
  labels?: Partial<GridLabels>;
}

/** Every key core reads, so that any other has to belong to a module. */
const CORE_OPTIONS: Readonly<Record<keyof CoreGridOptions, true>> = {
  columns: true,
  defaultColDef: true,
  getRowId: true,
  modules: true,
  layout: true,
  rowHeight: true,
  headerHeight: true,
  instanceGap: true,
  maxInstances: true,
  keyboard: true,
  ariaLabel: true,
  labels: true,
};

/** What the sizes are unless the options set them, in px. */
const DEFAULT_SIZES = { rowHeight: 24, headerHeight: 24, instanceGap: 8 };

/**
 * Everything a grid instance owns, independent of the DOM.
 *
 * `<ls-grid>` provides this on a context and reads from it at render time; keeping
 * it a plain object rather than an element is what lets the whole data path be
 * exercised without a browser.
 */
export class GridController<TData = unknown> {
  readonly pipeline: GridPipeline<TData>;
  readonly registry: ModuleRegistry<TData>;
  readonly api: GridApi<TData>;
  readonly columns: ReadableSignal<readonly ResolvedColumn<TData>[]>;

  private readonly optionsSignal: WritableSignal<GridOptions<TData>>;
  private readonly containerSignal: WritableSignal<{ width: number; height: number }>;
  readonly keyboard: KeyboardNavigation<TData>;
  private keyboardOptions: KeyboardOptions<TData> | undefined;
  /** The columns the config last gave, which the api may have replaced since. */
  private givenColumns: ColumnDefs<TData>;
  /** Brings a row into view, which is for the element as it has what scrolls. */
  onScrollToRow: ((id: string) => void) | undefined;
  private readonly dispatcher: (type: string, detail: unknown) => void;

  constructor(
    options: GridOptions<TData>,
    dispatch: (type: string, detail: unknown) => void,
    host?: EventTarget,
  ) {
    this.dispatcher = dispatch;
    this.optionsSignal = signal(options);
    this.givenColumns = options.columns;
    this.containerSignal = signal({ width: 0, height: 0 });

    this.pipeline = new GridPipeline<TData>({
      getRowId: options.getRowId ?? defaultGetRowId,
      engine: createLayoutEngine(options.layout ?? 'flow'),
      // Followed, as a module's settings can change its columns.
      instanceWidth: () => this.columns.get().reduce((total, column) => total + column.width, 0),
    });

    // From the store and not from the api, as a module and `rowData` change rows too.
    this.pipeline.store.subscribe((result) => dispatch(GRID_EVENTS.DATA_CHANGED, { result }));

    this.registry = new ModuleRegistry<TData>({
      pipeline: this.pipeline,
      getColumns: () => this.columns.get(),
      dispatch,
      ...(host ? { host } : {}),
    });

    this.columns = computed(() => {
      const current = this.optionsSignal.get();
      // Modules contribute columns, so a module changing its own options — the
      // selection checkbox being turned off, say — has to reach this too.
      this.registry.version.get();
      // Module columns lead: a selection checkbox belongs at the left edge, and a
      // consumer who wants otherwise can place it explicitly instead.
      const defs = [...this.registry.provideColumns(), ...current.columns];
      const resolution: ColumnResolutionOptions<TData> = {};
      if (current.defaultColDef !== undefined) resolution.defaultColDef = current.defaultColDef;
      // Modules rewrite the resolved list, such as its order and widths, after every
      // column exists, so one that moves columns can see the ones another added.
      const columns = this.registry.transformColumns(resolveColumns<TData>(defs, resolution));
      // Numbered again, as it is by this that a screen reader is told a cell's place.
      return columns.map((column, index) =>
        column.index === index ? column : { ...column, index },
      );
    });

    for (const module of options.modules ?? []) this.registry.register(module);
    this.assertOptionsHaveOwners(options);
    // Before the modules start, as each is given it.
    this.api = this.createApi();
    this.registry.api = this.api;
    this.registry.configure(asRecord(options));
    this.registry.start();

    this.keyboardOptions = options.keyboard;
    this.keyboard = new KeyboardNavigation(
      this.registry.focus,
      this.pipeline,
      () => this.keyboardOptions ?? {},
    );

    this.syncViewport();
  }

  /** Focus position and traversal. */
  get focus(): FocusController {
    return this.registry.focus;
  }

  get options(): GridOptions<TData> {
    return this.optionsSignal.get();
  }

  /** The words to use, with English for any not given. */
  get labels(): GridLabels {
    return { ...DEFAULT_LABELS, ...this.options.labels };
  }

  setOptions(next: Partial<GridOptions<TData>>): void {
    this.assertOptionsHaveOwners(next);
    // As for a module's: only a different value replaces what the api has set.
    if ('keyboard' in next && !sameSettings(next.keyboard, this.options.keyboard)) {
      this.keyboardOptions = next.keyboard;
    }
    if (next.modules) this.assertSameModules(next.modules);
    if ('getRowId' in next) this.pipeline.store.setRowId(next.getRowId ?? defaultGetRowId);

    const merged = { ...this.options, ...next };
    if (next.columns) {
      // As for a module's option, and for the keyboard above.
      if (sameColumns(next.columns, this.givenColumns)) merged.columns = this.options.columns;
      this.givenColumns = next.columns;
    }
    this.optionsSignal.set(merged);
    this.registry.configure(asRecord(next));
    if (next.layout !== undefined) this.pipeline.setEngine(createLayoutEngine(next.layout));
    this.syncViewport();
  }

  /**
   * Refuses to add modules to a grid that is made, or to take them away.
   *
   * Compared by name, as options that are built again have new ones of the same.
   */
  private assertSameModules(modules: readonly GridModule<TData>[]): void {
    const names = (list: readonly GridModule<TData>[] = []) =>
      list
        .map(({ id }) => id)
        .sort()
        .join(', ');
    const [was, now] = [names(this.options.modules), names(modules)];
    if (was === now) return;
    throw new Error(
      `The modules of a grid cannot change once it is made. It has [${was}], and was given [${now}]. Make a new grid.`,
    );
  }

  /**
   * Refuses a key that nothing reads.
   *
   * Setting `sort` without the sort module would otherwise do nothing at all,
   * and look the same as a setting that does not work.
   */
  private assertOptionsHaveOwners(options: Partial<GridOptions<TData>>): void {
    for (const [key, value] of Object.entries(options)) {
      if (value === undefined || key in CORE_OPTIONS) continue;
      this.assertHasOwner(key);
    }
  }

  private assertHasOwner(key: string): void {
    if (this.registry.takesOption(key)) return;
    throw new Error(
      `The grid option "${key}" is set, but nothing uses it. Add the module it belongs to, or check the spelling.`,
    );
  }

  /** Called by the host's ResizeObserver. */
  setContainerSize(width: number, height: number): void {
    const current = this.containerSignal.get();
    if (current.width === width && current.height === height) return;
    this.containerSignal.set({ width, height });
    this.syncViewport();
  }

  get layout(): ReadableSignal<LayoutResult> {
    return this.pipeline.layout;
  }

  /** Ids of the rows that were in view when that was last told. */
  private rowIdsInView: readonly string[] = [];

  /** Tells of the rows that have come into view and left it. None are, unless the grid is shown. */
  tellRowsInView(shown: boolean): void {
    const was = this.rowIdsInView;
    const now = shown ? this.pipeline.drawnRowIds.get() : [];
    if (now === was) return;
    this.rowIdsInView = now;

    const [before, after] = [new Set(was), new Set(now)];
    const entered = now.filter((id) => !before.has(id));
    const left = was.filter((id) => !after.has(id));
    // The same rows in another order are no news to anyone.
    if (entered.length === 0 && left.length === 0) return;
    this.dispatcher(GRID_EVENTS.ROWS_IN_VIEW_CHANGED, {
      rowIds: now,
      entered,
      left,
    } satisfies RowsInViewChangedDetail);
  }

  /** Ends the modules, for a grid that has left the page. The rows and settings stay. */
  stop(): void {
    this.registry.destroy();
  }

  /** Begins them again, for one that is back. Does nothing while they are running. */
  start(): void {
    this.registry.start();
  }

  private syncViewport(): void {
    const options = this.optionsSignal.get();
    const container = this.containerSignal.get();

    const metrics: ViewportMetrics = {
      width: container.width,
      // Before the first measurement, fall back to a viewport-ish height so the
      // grid produces a sensible first paint rather than one row per instance.
      height: container.height > 0 ? container.height : 600,
      rowHeight: options.rowHeight ?? DEFAULT_SIZES.rowHeight,
      headerHeight: options.headerHeight ?? DEFAULT_SIZES.headerHeight,
      instanceWidth: 0,
      instanceGap: options.instanceGap ?? DEFAULT_SIZES.instanceGap,
      ...(options.maxInstances === undefined ? {} : { maxInstances: options.maxInstances }),
    };

    this.pipeline.setViewport(metrics);
  }

  private createApi(): GridApi<TData> {
    const core: CoreGridApi<TData> = {
      applyTransaction: (transaction: RowTransaction<TData>): TransactionResult =>
        this.pipeline.store.applyTransaction(transaction),
      setRowData: (data) => this.pipeline.store.setRowData(data),
      getRow: (id) => this.pipeline.store.getRow(id),
      getRowCount: () => this.pipeline.store.size,
      // The registry knows options by name alone, and the types say what each holds.
      getOption: <K extends FeatureOption>(name: K) =>
        (name === 'keyboard' ? this.keyboardOptions : this.registry.getOption(name)) as
          | GridOptions<TData>[K]
          | undefined,
      setOption: (name, value) => {
        if (name === 'keyboard') {
          this.keyboardOptions = value as KeyboardOptions<TData> | undefined;
          return;
        }
        if (name in CORE_OPTIONS) {
          throw new Error(`"${name}" is not the option of a feature. Set it in gridOptions.`);
        }
        this.assertHasOwner(name);
        this.registry.setOption(name, value);
      },
      setColumnDefs: (columns) => this.optionsSignal.set({ ...this.options, columns }),
      getColumns: () => this.columns.get(),
      getCellFromEvent: (event) => cellFromEvent(event, this),
      getColumnFromEvent: (event) => columnFromEvent(event, this),
      getLayout: () => this.pipeline.layout.get(),
      getRowIdsInView: () => this.rowIdsInView,
      scrollToRow: (id) => this.onScrollToRow?.(id),
      refresh: () => this.pipeline.projector.invalidate(),
      getModule: (id) => this.registry.get(id),
      // The registry keys slices by module id; `GridState` is the typed view of
      // that same object, assembled by whichever modules are imported.
      getState: () => this.registry.getState() as GridState,
      setState: (state) => this.registry.setState(state as Record<string, unknown>),
    };

    for (const { id } of this.options.modules ?? []) {
      if (id in core || id in CORE_OPTIONS) {
        throw new Error(`A module cannot be called "${id}", which the grid uses itself.`);
      }
    }
    Object.assign(core, this.registry.moduleApis());

    // The cast is the accepted cost of typing module methods by declaration
    // merging: whether they exist is a runtime fact about which modules were
    // registered, which the type system cannot express. Registering a module is
    // what makes its methods both present and typed.
    return core as GridApi<TData>;
  }
}

/** Modules add their own keys to the options, which core knows only by name. */
const asRecord = (options: object): Readonly<Record<string, unknown>> => ({ ...options });

/** Whether two lists have the same columns, though each may be written out afresh. */
function sameColumns<TData>(a: ColumnDefs<TData>, b: ColumnDefs<TData>): boolean {
  return a === b || (a.length === b.length && a.every((column, i) => sameSettings(column, b[i])));
}

function defaultGetRowId(data: unknown): string {
  const id = (data as { id?: unknown } | null)?.id;
  if (typeof id === 'string') return id;
  if (typeof id === 'number') return String(id);
  throw new Error(
    'Rows need an id. Give each row a string or number `id`, or pass a getRowId option.',
  );
}
