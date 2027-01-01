import { FlowLayoutEngine } from '../layout/flow-layout-engine.js';
import { type BlockRange, blockInView, blocksNearView } from '../layout/blocks-near-view.js';
import type { LayoutEngine, LayoutResult, ViewportMetrics } from '../layout/types.js';
import { RowProjector } from '../projection/row-projector.js';
import type { ProjectionStage } from '../projection/types.js';
import { type ReadableSignal, type WritableSignal, computed, signal } from '../reactive/index.js';
import { RowStore, type RowStoreOptions } from '../store/row-store.js';

export interface GridPipelineOptions<TData> extends RowStoreOptions<TData> {
  engine?: LayoutEngine;
  viewport?: ViewportMetrics;
  /** How wide the columns are, for an instance to follow. Else as the viewport says. */
  instanceWidth?: () => number;
}

const NO_VIEWPORT: ViewportMetrics = {
  width: 0,
  height: 0,
  rowHeight: 32,
  headerHeight: 32,
  instanceWidth: 0,
  instanceGap: 0,
};

/**
 * Composes the read path: rows → projection → layout, all as memoised signals.
 *
 * Reading `layout` is the only thing `<ls-grid>` does at render time. Because each
 * step is a computed, work happens strictly on demand and strictly when an actual
 * dependency changed — a value tick invalidates neither the projection nor the
 * layout, so both are skipped and only the affected cells re-render.
 */
export class GridPipeline<TData = unknown> {
  readonly store: RowStore<TData>;
  readonly projector: RowProjector<TData>;
  readonly layout: ReadableSignal<LayoutResult>;
  /** Which of the layout's instances to draw. */
  readonly drawn: ReadableSignal<BlockRange>;
  /** Ids of the store's rows that are drawn, each once. None in a grid with no width. */
  readonly drawnRowIds: ReadableSignal<readonly string[]>;
  /** Which of them the reader is looking at. */
  readonly inView: ReadableSignal<number>;

  private readonly viewportSignal: WritableSignal<ViewportMetrics>;
  private readonly fitted: ReadableSignal<ViewportMetrics>;
  private readonly engineSignal: WritableSignal<LayoutEngine>;
  // Apart, so that scrolling one way asks nothing of what follows the other.
  private readonly scrolledAcross = signal(0);
  private readonly scrolledDown = signal(0);

  constructor(options: GridPipelineOptions<TData>) {
    this.store = new RowStore<TData>({ getRowId: options.getRowId });
    this.projector = new RowProjector(this.store);
    this.viewportSignal = signal(options.viewport ?? NO_VIEWPORT);
    this.engineSignal = signal<LayoutEngine>(options.engine ?? new FlowLayoutEngine());

    // Of its own, so that columns made again at the same width lay nothing out.
    const { instanceWidth } = options;
    const width = instanceWidth && computed(instanceWidth);
    this.fitted = computed(() => {
      const viewport = this.viewportSignal.get();
      return width ? { ...viewport, instanceWidth: width.get() } : viewport;
    });

    this.layout = computed(() => {
      const engine = this.engineSignal.get();
      const viewport = this.fitted.get();
      return engine.layout(
        this.projector.rows.get(),
        engine.followsScroll ? { ...viewport, scrollOffset: this.scrolledDown.get() } : viewport,
      );
    });

    this.drawn = computed(
      () => {
        const { instances, list } = this.layout.get();
        if (list) return { first: 0, last: instances.length - 1 };
        return blocksNearView(instances, this.scrolledAcross.get(), this.fitted.get().width);
      },
      (a, b) => a.first === b.first && a.last === b.last,
    );
    this.drawnRowIds = computed(
      () => {
        if (this.fitted.get().width === 0) return [];
        const { instances, stickyRows = [] } = this.layout.get();
        const { first, last } = this.drawn.get();
        const rows = instances.slice(first, last + 1).flatMap((instance) => instance.rows);
        const ids = new Set([...stickyRows, ...rows].map((row) => row.rowId));
        return [...ids].filter((id) => this.store.has(id));
      },
      (a, b) => a.length === b.length && a.every((id, index) => id === b[index]),
    );
    this.inView = computed(() => {
      const { instances, list } = this.layout.get();
      return list ? 0 : blockInView(instances, this.scrolledAcross.get(), this.fitted.get().width);
    });
  }

  get viewport(): ViewportMetrics {
    return this.fitted.get();
  }

  setViewport(metrics: ViewportMetrics): void {
    this.viewportSignal.set(metrics);
  }

  /** Where the reader has scrolled to, in px from the start. */
  setScroll(across: number, down: number): void {
    this.scrolledAcross.set(across);
    this.scrolledDown.set(down);
  }

  get engine(): LayoutEngine {
    return this.engineSignal.get();
  }

  setEngine(engine: LayoutEngine): void {
    this.engineSignal.set(engine);
  }

  addStage(stage: ProjectionStage<TData>): () => void {
    return this.projector.addStage(stage);
  }
}
