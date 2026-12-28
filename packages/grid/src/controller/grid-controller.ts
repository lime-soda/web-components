import type { GridOptions } from '../index.js';
import type { CoreGridApi, GridApi, GridState } from '../api/types.js';
import { resolveColumns } from '../columns/resolve-columns.js';
import type { ColumnDefs, ColumnResolutionOptions, ResolvedColumn } from '../columns/types.js';
import type { FocusController } from './focus-controller.js';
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
  /** Height of a row, in px. Unset, it comes from the `--grid-row-height` token. */
  rowHeight?: number;
  /** Height of the headings, in px. Unset, `--grid-header-height`. */
  headerHeight?: number;
  /** Space between instances, in px. Unset, `--grid-instance-gap`. */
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

/** The sizes the layout is worked out from. */
export interface GridSizes {
  readonly rowHeight: number;
  readonly headerHeight: number;
  readonly instanceGap: number;
}

/** What the tokens come to by default, until the element has measured them. */
const DEFAULT_SIZES: GridSizes = { rowHeight: 24, headerHeight: 24, instanceGap: 8 };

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
  private keyboardOptions: KeyboardOptions<TData>;
  private tokenSizes = DEFAULT_SIZES;
  private readonly dispatcher: (type: string, detail: unknown) => void;

  constructor(options: GridOptions<TData>, dispatch: (type: string, detail: unknown) => void) {
    this.dispatcher = dispatch;
    this.optionsSignal = signal(options);
    this.containerSignal = signal({ width: 0, height: 0 });

    this.pipeline = new GridPipeline<TData>({
      getRowId: options.getRowId ?? defaultGetRowId,
      engine: engineFor(options.layout ?? 'flow'),
      // Followed, as a module's settings can change its columns.
      instanceWidth: () => this.columns.get().reduce((total, column) => total + column.width, 0),
    });

    this.registry = new ModuleRegistry<TData>({
      pipeline: this.pipeline,
      getColumns: () => this.columns.get(),
      dispatch,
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
      // Modules rewrite the resolved list — order, widths, pinning — after every
      // column exists, so one that moves columns can see the ones another added.
      return this.registry.transformColumns(resolveColumns<TData>(defs, resolution));
    });

    for (const module of options.modules ?? []) this.registry.register(module);
    this.assertOptionsHaveOwners(options);
    this.registry.configure(asRecord(options));
    this.registry.start();

    this.keyboardOptions = options.keyboard ?? {};
    this.keyboard = new KeyboardNavigation(
      this.registry.focus,
      this.pipeline,
      () => this.keyboardOptions,
    );

    this.api = this.createApi();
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
      this.keyboardOptions = next.keyboard ?? {};
    }
    const merged = { ...this.optionsSignal.get(), ...next };
    this.optionsSignal.set(merged);
    this.registry.configure(asRecord(next));
    if (next.layout !== undefined) this.pipeline.setEngine(engineFor(next.layout));
    this.syncViewport();
  }

  /**
   * Refuses a key that nothing reads.
   *
   * Setting `sort` without the sort module would otherwise do nothing at all,
   * and look the same as a setting that does not work.
   */
  private assertOptionsHaveOwners(options: Partial<GridOptions<TData>>): void {
    for (const [key, value] of Object.entries(options)) {
      if (value === undefined || key in CORE_OPTIONS || this.registry.takesOption(key)) continue;
      throw new Error(
        `The grid option "${key}" is set, but nothing uses it. Add the module it belongs to, or check the spelling.`,
      );
    }
  }

  /** Called by the host's ResizeObserver. */
  setContainerSize(width: number, height: number): void {
    const current = this.containerSignal.get();
    if (current.width === width && current.height === height) return;
    this.containerSignal.set({ width, height });
    this.syncViewport();
  }

  /** What the size tokens come to, for the sizes the options leave unset. */
  setTokenSizes(sizes: GridSizes): void {
    const current = this.tokenSizes;
    if (
      current.rowHeight === sizes.rowHeight &&
      current.headerHeight === sizes.headerHeight &&
      current.instanceGap === sizes.instanceGap
    ) {
      return;
    }
    this.tokenSizes = sizes;
    this.syncViewport();
  }

  get layout(): ReadableSignal<LayoutResult> {
    return this.pipeline.layout;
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
    const rowHeight = options.rowHeight ?? this.tokenSizes.rowHeight;
    const headerHeight = options.headerHeight ?? this.tokenSizes.headerHeight;

    const metrics: ViewportMetrics = {
      width: container.width,
      // Before the first measurement, fall back to a viewport-ish height so the
      // grid produces a sensible first paint rather than one row per instance.
      height: container.height > 0 ? container.height : 600,
      rowHeight,
      headerHeight,
      instanceWidth: 0,
      instanceGap: options.instanceGap ?? this.tokenSizes.instanceGap,
      ...(options.maxInstances === undefined ? {} : { maxInstances: options.maxInstances }),
    };

    this.pipeline.setViewport(metrics);
  }

  private createApi(): GridApi<TData> {
    const core: CoreGridApi<TData> = {
      applyTransaction: (transaction: RowTransaction<TData>): TransactionResult => {
        const result = this.pipeline.store.applyTransaction(transaction);
        this.dispatcher('ls-grid-data-changed', { result });
        return result;
      },
      setRowData: (data) => {
        const result = this.pipeline.store.setRowData(data);
        this.dispatcher('ls-grid-data-changed', { result });
        return result;
      },
      getRow: (id) => this.pipeline.store.getRow(id),
      getRowCount: () => this.pipeline.store.size,
      getKeyboard: () => this.keyboardOptions,
      setKeyboard: (options) => {
        this.keyboardOptions = options;
      },
      setColumnDefs: (columns) => this.setOptions({ columns }),
      getColumns: () => this.columns.get(),
      getLayout: () => this.pipeline.layout.get(),
      scrollToRow: (id) => this.dispatcher('ls-grid-scroll-to-row', { id }),
      refresh: () => this.pipeline.projector.invalidate(),
      getModule: (id) => this.registry.get(id),
      // The registry keys slices by module id; `GridState` is the typed view of
      // that same object, assembled by whichever modules are imported.
      getState: () => this.registry.getState() as GridState,
      setState: (state) => this.registry.setState(state as Record<string, unknown>),
    };

    // Module methods are merged in, never allowed to shadow a core method.
    const extensions = this.registry.apiExtensions();
    for (const [key, value] of Object.entries(extensions)) {
      if (key in core) {
        throw new Error(`A module tried to override the core GridApi method "${key}".`);
      }
      (core as unknown as Record<string, unknown>)[key] = value;
    }

    // The cast is the accepted cost of typing module methods by declaration
    // merging: whether they exist is a runtime fact about which modules were
    // registered, which the type system cannot express. Registering a module is
    // what makes its methods both present and typed.
    return core as GridApi<TData>;
  }
}

/** Modules add their own keys to the options, which core knows only by name. */
const asRecord = (options: object): Readonly<Record<string, unknown>> => ({ ...options });

function engineFor(mode: LayoutMode) {
  return createLayoutEngine(mode);
}

function defaultGetRowId(data: unknown): string {
  const id = (data as { id?: unknown } | null)?.id;
  if (typeof id === 'string') return id;
  if (typeof id === 'number') return String(id);
  throw new Error(
    'Rows need an id. Give each row a string or number `id`, or pass a getRowId option.',
  );
}
