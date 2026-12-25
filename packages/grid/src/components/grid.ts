import * as tokens from '@lime-soda/tokens/grid';
import { provide } from '@lit/context';
import { LitElement, css, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { propertyOf } from '../theme/read-token.js';
import { GRID_EVENTS } from '../api/events.js';
import type { GridApi } from '../api/types.js';
import { gridContext } from '../context/index.js';
import { GridController, type GridOptions } from '../controller/grid-controller.js';
import { handleNavigationKey } from '../controller/keyboard-navigation.js';
import { INSTANCE_PARTS, forwardedParts } from './part-forwarding.js';
import { SignalWatcher } from '../reactive/index.js';
import type { DisplayRow, LayoutInstance } from '../layout/types.js';
import { InstanceVirtualizer } from '../virtualize/instance-virtualizer.js';

/**
 * The grid host.
 *
 * Owns the controller, provides it on a context, measures the container, and
 * decides which instances are worth rendering. Everything below reads from the
 * context, so nothing is drilled down the tree.
 *
 * @csspart scroller - The scrolling viewport
 * @csspart instance - One instance: a block of rows filled to the viewport height
 * @csspart instance-header - The static column header, in the stacked layout only
 * @csspart instance-sticky - The pinned group heading band, in the stacked layout only
 * @csspart placeholder - Stands in for an instance that is scrolled out of view
 * @csspart instance-grid - An instance's grid container, which owns the column tracks
 * @csspart row - One row
 * @csspart header-cell - One column heading
 * @csspart cell - One cell
 * @csspart cell-content - A cell's content, inside its padding
 * @csspart header-label - A column heading's text
 * @csspart header-slots - Where modules add header controls
 * @csspart header-band-cell - One cell of the band beneath the headings
 * @csspart tree-expander - The expand/collapse control (tree module)
 * @csspart sort-indicator - The sort direction arrow (sort module)
 * @csspart selection-checkbox - A selection checkbox (selection module)
 * @csspart cell-editor - The input inside a cell being edited (edit module)
 *
 * @fires ls-grid-ready - The grid is ready and its api can be used
 * @fires ls-grid-data-changed - A transaction was applied
 * @fires ls-grid-layout-changed - The instances were laid out again
 * @fires ls-grid-sort-changed - The sort model changed (sort module)
 * @fires ls-grid-filter-changed - A filter was set or cleared (filter module)
 * @fires ls-grid-expansion-changed - A row was expanded or collapsed (tree module)
 * @fires ls-grid-selection-changed - The selection changed (selection module)
 * @fires ls-grid-cell-edit-started - An editor was opened (edit module)
 * @fires ls-grid-cell-edit-stopped - An editor was closed, committed or not (edit module)
 * @fires ls-grid-cell-value-changed - A cell's value was written: by an edit, a paste or a fill (edit module)
 *
 * @customElement ls-grid
 */
export class Grid<TData = unknown> extends SignalWatcher(LitElement) {
  static override styles = [
    // The token definitions, exactly as the button adopts its own: `--grid-*`
    // declared on the host in terms of the design system's semantic tier, and
    // inherited from here into every shadow root below.
    tokens.props,
    css`
      :host {
        display: block;
        height: 100%;
        overflow: hidden;
        color: ${tokens.cell.text};
        background: ${tokens.background};
        font-family: ${tokens.font.family};
        font-size: ${tokens.font.size};
        -webkit-font-smoothing: antialiased;
      }

      /* Chrome above, scrolling body below. Only the body scrolls. */
      .viewport {
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        box-sizing: border-box;
      }

      .scroller {
        width: 100%;
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        box-sizing: border-box;
      }

      .viewport[data-layout='flow'] > .scroller {
        height: 100%;
      }

      /*
     * Static header. Clipped rather than scrolling, and nudged sideways to follow
     * the body — a scroll container of its own would need its position driven
     * anyway, and would add a second scrollbar.
     */
      .stack-chrome {
        flex: 0 0 auto;
        overflow: hidden;
        /* Matches the width the body's scrollbar takes, so columns stay in line. */
        padding-right: var(--_grid-scrollbar-width, 0px);
        box-sizing: border-box;
      }

      .stack-chrome-header {
        transform: translateX(calc(-1 * var(--_grid-scroll-left, 0px)));
      }

      .scroller[data-layout='flow'] {
        display: flex;
        align-items: flex-start;
        gap: ${tokens.instance.gap};
        overflow-y: hidden;
      }

      .instance-slot {
        flex: 0 0 auto;
        box-sizing: border-box;
        height: var(--_grid-instance-height, auto);
      }

      /* Offscreen instances keep their exact footprint so the scrollbar never jumps. */
      .placeholder {
        display: grid;
        /*
         * The width of the columns is given to what is inside the border, here
         * and in the instance, and the slot takes its size from that. A theme
         * can then change the border without the last column being clipped.
         */
        grid-template-columns: var(--_grid-instance-width);
        box-sizing: border-box;
        height: 100%;
        background: ${tokens.instance.placeholderBackground};
        border: ${tokens.instance.border};
        border-radius: ${tokens.instance.radius};
      }

      /* Holds the size tokens, so that they can be measured. Never drawn. */
      .sizes {
        position: absolute;
        visibility: hidden;
        pointer-events: none;
      }

      .sizes > .heights {
        width: ${tokens.header.height};
        height: ${tokens.row.height};
      }

      .sizes > .gap {
        width: ${tokens.instance.gap};
      }

      .stack-spacer {
        width: 100%;
        height: var(--_grid-spacer-height, 0);
      }

      /*
     * Pinned group headings, at the top of the body.
     *
     * These stay sticky, and correctly so: they are derived from the rows and
     * scroll horizontally with them, so being inside the scroller is what keeps
     * them aligned with no extra plumbing.
     *
     * The negative margin takes the band out of the flow so it overlays the rows
     * passing beneath rather than displacing them — otherwise every row would be
     * pushed down by the depth of the current group, and shift as that changed.
     */
      .stack-sticky {
        position: sticky;
        top: 0;
        z-index: 1;
        margin-bottom: calc(-1 * var(--_grid-sticky-height, 0px));

        /*
         * The band's own bottom edge would be a second line.
         *
         * It keeps its sides, which continue the body's outline through the row
         * it covers — dropping those left a gap in the grid's left and right
         * edges for exactly one row's height. What it does not need is a bottom:
         * the row inside it already draws a separator, and an instance border
         * beneath that is a heavier line one pixel lower.
         */
        border-bottom: none;
      }
    `,
  ];

  @property({ attribute: false })
  accessor gridOptions: GridOptions<TData> | undefined;

  @property({ attribute: false })
  accessor rowData: readonly TData[] | undefined;

  @provide({ context: gridContext })
  accessor controller: GridController<TData> | undefined;

  @state()
  private accessor visibleInstances: ReadonlySet<string> = new Set();

  /**
   * Body scroll offset, so the static header can follow it sideways.
   *
   * Not named `scrollLeft`: that is an inherited DOM property, and shadowing it
   * with a reactive accessor breaks the element outright.
   */
  @state()
  private accessor bodyScrollLeft = 0;

  /** Width the body's scrollbar occupies. Zero with overlay scrollbars. */
  @state()
  private accessor scrollbarWidth = 0;

  /**
   * The pinned group band's instance, reused while its rows are unchanged.
   *
   * A fresh object literal per render would reassign the property on every
   * update — a resize, a tick, any repaint — and re-render the whole band each
   * time, which reads as a flicker.
   */
  private stickyInstance: LayoutInstance | undefined;
  private stickyKey = '';

  private readonly scrollerRef = createRef<HTMLElement>();
  private readonly heightsRef = createRef<HTMLElement>();
  private readonly gapRef = createRef<HTMLElement>();
  private sizeObserver?: ResizeObserver;
  private virtualizer?: InstanceVirtualizer;
  private resizeObserver?: ResizeObserver;
  // Explicit `| undefined` rather than `?`: exactOptionalPropertyTypes forbids
  // assigning undefined back to an optional property, and these are cleared on
  // teardown.
  private scrollHandler: (() => void) | undefined;
  private readyDispatched = false;

  /** Throws until `gridOptions` has been set. */
  get api(): GridApi<TData> {
    if (!this.controller) {
      throw new Error('The grid has no options yet. Set .gridOptions before reading .api.');
    }
    return this.controller.api;
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('gridOptions') && this.gridOptions) {
      if (this.controller) {
        this.controller.setOptions(this.gridOptions);
      } else {
        this.controller = new GridController<TData>(this.gridOptions, (type, detail) =>
          this.emit(type, detail),
        );
      }
    }

    if (changed.has('rowData') && this.rowData && this.controller) {
      this.controller.pipeline.store.setRowData(this.rowData);
    }
  }

  override firstUpdated(): void {
    const scroller = this.scrollerRef.value;
    if (!scroller) return;

    this.resizeObserver = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      this.controller?.setContainerSize(width, height);
      // Overlay scrollbars report zero; classic ones report their width, which
      // the static header must reserve or its columns sit proud of the body's.
      this.scrollbarWidth = scroller.offsetWidth - scroller.clientWidth;
    });
    this.resizeObserver.observe(scroller);

    // Before the first paint, then whenever a token changes: from a class, a
    // media query or a stylesheet arriving late.
    this.measureSizes();
    this.sizeObserver = new ResizeObserver(() => this.measureSizes());
    for (const element of [this.heightsRef.value, this.gapRef.value]) {
      if (element) this.sizeObserver.observe(element);
    }

    this.virtualizer = new InstanceVirtualizer(
      (visible) => {
        this.visibleInstances = new Set(visible);
        // Focus needs the same answer this render does. It picks the grid's one
        // tab stop, and an instance that has been released cannot hold it.
        this.controller?.focus.setMounted(this.visibleInstances);
      },
      { root: scroller },
    );

    this.syncScrollBehaviour();
    this.dispatchReady();
  }

  override updated(): void {
    this.syncScrollBehaviour();
    this.dispatchReady();
  }

  /**
   * Whether focus has entered or left the grid.
   *
   * `focusin` and `focusout` rather than `focus` and `blur`, because only the
   * former bubble — the cell that gains focus is several shadow roots down.
   *
   * `relatedTarget` says where focus went. Moving between two cells retargets
   * it to this host, so the grid can tell "somewhere else inside me" from
   * "somewhere else entirely" and only reports the latter as leaving.
   */
  private readonly handleFocusIn = (): void => {
    this.controller?.focus.setWithinGrid(true);
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next !== null && this.contains(next as Node)) return;
    this.controller?.focus.setWithinGrid(false);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    // The rows are one list however they are arranged, so the element holding
    // all of them is the grid. Instances are groups of rows within it.
    this.setAttribute('role', 'grid');
    this.addEventListener('focusin', this.handleFocusIn);
    this.addEventListener('focusout', this.handleFocusOut);
    // On the host rather than on the scroller. The stack renders its header in
    // chrome *above* the scroller, so a key pressed while a header cell had
    // focus bubbled past a listener that was not in its path and did nothing —
    // the stack was navigable in the body and inert in the header. Bound here,
    // no part of the grid can be outside the handler, whatever chrome is added
    // later.
    this.addEventListener('keydown', this.handleKeyDown);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('focusin', this.handleFocusIn);
    this.removeEventListener('focusout', this.handleFocusOut);
    this.removeEventListener('keydown', this.handleKeyDown);
    this.resizeObserver?.disconnect();
    this.sizeObserver?.disconnect();
    this.virtualizer?.disconnect();
    if (this.scrollHandler && this.scrollerRef.value) {
      this.scrollerRef.value.removeEventListener('scroll', this.scrollHandler);
      this.scrollHandler = undefined;
    }
    this.controller?.destroy();
    this.controller = undefined;
    this.readyDispatched = false;
  }

  override render(): unknown {
    const controller = this.controller;
    if (!controller) return nothing;

    const mode = controller.options.layout ?? 'flow';
    const layout = controller.layout.get();

    // Totals describe the data, not the markup: the rows on screen are a
    // fraction of them, which is the case aria-rowcount exists for. One is
    // added for the header row.
    this.setAttribute('role', controller.registry.gridRole());
    this.setAttribute('aria-rowcount', String(controller.pipeline.projector.rows.get().length + 1));
    this.setAttribute('aria-colcount', String(controller.columns.get().length));
    // Only when something installed can actually hold more than one selection.
    // Announcing it on a grid that cannot is a promise to a reader that the
    // grid then fails to keep.
    if (controller.registry.multiSelectable()) {
      this.setAttribute('aria-multiselectable', 'true');
    } else {
      this.removeAttribute('aria-multiselectable');
    }
    // On the grid itself. It used to label the scroller, from when each
    // instance was its own grid — and a labelled div is exposed rather than
    // passed through, so it stood between the grid and its rows as a child no
    // grid is allowed to have.
    this.setAttribute('aria-label', controller.options.ariaLabel ?? 'Data grid');

    // The engine's capacity arithmetic and the CSS that lays rows out must agree.
    // Publishing the configured heights as custom properties is what keeps them
    // in step; leaving CSS on its own default silently overflows every instance.
    return html`
      <div class="sizes" role="presentation">
        <div class="heights" ${ref(this.heightsRef)}></div>
        <div class="gap" ${ref(this.gapRef)}></div>
      </div>
      <div class="viewport" data-layout=${mode} style=${styleMap(this.scrollerProperties())}>
        ${mode === 'stack' ? this.renderStackChrome(layout) : nothing}
        <div class="scroller" part="scroller" data-layout=${mode} ${ref(this.scrollerRef)}>
          ${mode === 'stack' ? this.renderStack(layout) : this.renderFlow(layout)}
        </div>
      </div>
    `;
  }

  /**
   * The geometry, as custom properties.
   *
   * Set even where it came from a token to begin with. The layout decided how
   * many rows fit from these numbers, so CSS has to lay rows out at exactly
   * them, or every instance quietly overflows.
   */
  private scrollerProperties(): Record<string, string> {
    const controller = this.controller;
    if (!controller) return {};

    const viewport = controller.pipeline.viewport;
    const bandHeight = controller.registry.headerBandHeight();
    return {
      [propertyOf(tokens.row.height)]: `${viewport.rowHeight}px`,
      /*
       * The heading row alone, not the whole header.
       *
       * `viewport.headerHeight` is the sum — headings plus any band a module
       * added — because that is what the layout engine needs in order to know
       * how many rows fit. The heading row itself must not grow by the band's
       * height as well, or the header is charged for it twice.
       */
      [propertyOf(tokens.header.height)]: `${viewport.headerHeight - bandHeight}px`,
      '--_grid-header-band-height': `${bandHeight}px`,
      [propertyOf(tokens.instance.gap)]: `${viewport.instanceGap}px`,
      '--_grid-scroll-left': `${this.bodyScrollLeft}px`,
      '--_grid-scrollbar-width': `${this.scrollbarWidth}px`,
    };
  }

  private renderFlow(layout: ReturnType<GridController<TData>['layout']['get']>): unknown {
    const height = this.controller?.pipeline.viewport.height ?? 0;

    return repeat(
      layout.instances,
      (instance) => instance.id,
      (instance) => html`
        <div
          class="instance-slot"
          data-instance-id=${instance.id}
          style=${styleMap({
            '--_grid-instance-width': `${instance.width}px`,
            '--_grid-instance-height': `${height}px`,
          })}
          ${ref((element) => this.observeSlot(element))}
        >
          ${
            this.visibleInstances.has(instance.id)
              ? html`<ls-grid-instance
                  part="instance"
                  exportparts=${forwardedParts(INSTANCE_PARTS, this.moduleParts())}
                  .instance=${instance}
                ></ls-grid-instance>`
              : html`<div class="placeholder" part="placeholder"></div>`
          }
        </div>
      `,
    );
  }

  private renderStack(layout: ReturnType<GridController<TData>['layout']['get']>): unknown {
    const instance = layout.instances[0];
    if (!instance) return nothing;

    // Spacers above and below stand in for the rows outside the window, so the
    // scrollbar reflects the full dataset rather than what is realised.
    const below = Math.max(
      0,
      layout.totalHeight -
        instance.offset -
        instance.rows.length * (this.controller?.pipeline.viewport.rowHeight ?? 0),
    );

    // Group headings for the rows currently in view, pinned under the column
    // header. These are the topmost visible row's ancestors — the same chain the
    // flow layout re-emits at a break — so core pins them without knowing what a
    // group is.
    const stickyRows = layout.stickyRows ?? [];
    const rowHeight = this.controller?.pipeline.viewport.rowHeight ?? 0;
    const stickyInstance = this.stickyInstanceFor(instance, stickyRows);

    return html`
      ${
        stickyRows.length === 0
          ? nothing
          : html`<ls-grid-instance
              class="stack-sticky"
              role="presentation"
              part="instance-sticky"
              parts="rows"
              sticky
              exportparts=${forwardedParts(INSTANCE_PARTS, this.moduleParts())}
              .instance=${stickyInstance}
              style=${styleMap({
                '--_grid-sticky-height': `${stickyRows.length * rowHeight}px`,
              })}
            ></ls-grid-instance>`
      }
      <div
        class="stack-spacer"
        role="presentation"
        style=${styleMap({ '--_grid-spacer-height': `${instance.offset}px` })}
      ></div>
      <ls-grid-instance
        part="instance"
        parts="rows"
        exportparts=${forwardedParts(INSTANCE_PARTS, this.moduleParts())}
        .instance=${instance}
      ></ls-grid-instance>
      <div
        class="stack-spacer"
        role="presentation"
        style=${styleMap({ '--_grid-spacer-height': `${below}px` })}
      ></div>
    `;
  }

  /**
   * The band's instance, rebuilt only when the pinned rows themselves change.
   *
   * Keyed on the row ids: the layout object is replaced on every relayout, but
   * the group being pinned usually is not.
   */
  private stickyInstanceFor(
    instance: LayoutInstance,
    stickyRows: readonly DisplayRow[],
  ): LayoutInstance {
    const key = stickyRows.map((row) => row.rowId).join('\u0000');
    if (this.stickyInstance === undefined || key !== this.stickyKey) {
      this.stickyKey = key;
      // Same id as the instance it echoes: see LayoutInstance.pinned.
      this.stickyInstance = { ...instance, rows: stickyRows, pinned: true };
    }
    return this.stickyInstance;
  }

  /**
   * The stack layout's static chrome: the column header, outside the scroller.
   *
   * Outside rather than sticky inside it. Sticky would leave the browser
   * repositioning the header on every scroll frame, and would keep it inside the
   * very box it is meant to be independent of. Here it simply does not move, and
   * only the body scrolls.
   *
   * The two costs of taking it out are handled explicitly: it is nudged
   * horizontally to follow the body, and the chrome reserves the width of the
   * body's scrollbar so the columns stay in line.
   */
  private renderStackChrome(layout: ReturnType<GridController<TData>['layout']['get']>): unknown {
    const instance = layout.instances[0];
    if (!instance) return nothing;

    return html`
      <div class="stack-chrome" role="presentation">
        <ls-grid-instance
          class="stack-chrome-header"
          part="instance-header"
          parts="header"
          exportparts=${forwardedParts(INSTANCE_PARTS, this.moduleParts())}
          .instance=${instance}
        ></ls-grid-instance>
      </div>
    `;
  }

  /**
   * Offers keys to modules first, then falls back to the navigation floor.
   *
   * Modules get first refusal so the keyboard module's richer handling — row
   * skipping, instance jumps, the page keys — replaces the floor rather than
   * competing with it. What core keeps is what the announced role obliges it to
   * have: arrows, and a Tab that can leave.
   */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const controller = this.controller;
    if (!controller) return;

    const handled =
      controller.registry.handleKeyDown(event) || handleNavigationKey(event, controller.focus);

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** Part names modules contribute, forwarded from every instance. */
  private moduleParts(): readonly string[] {
    return this.controller?.registry.moduleParts() ?? [];
  }

  private observeSlot(element: Element | undefined): void {
    if (!element || !this.virtualizer) return;
    this.virtualizer.observe(element);
  }

  /**
   * Hands the layout what the size tokens come to.
   *
   * Measured from elements rather than parsed, so a token can be any length CSS
   * takes: a `calc()`, or `rem`.
   */
  private measureSizes(): void {
    const { heightsRef, gapRef } = this;
    if (!heightsRef.value || !gapRef.value) return;
    // The computed size, which a transform on an ancestor does not change.
    const heights = getComputedStyle(heightsRef.value);
    const rowHeight = parseFloat(heights.height);
    const headerHeight = parseFloat(heights.width);
    const instanceGap = parseFloat(getComputedStyle(gapRef.value).width);
    // Zero without the design system's stylesheet, when no token has a value.
    if (!(rowHeight > 0 && headerHeight > 0 && instanceGap >= 0)) return;
    this.controller?.setTokenSizes({ rowHeight, headerHeight, instanceGap });
  }

  private syncScrollBehaviour(): void {
    const scroller = this.scrollerRef.value;
    const controller = this.controller;
    if (!scroller || !controller) return;

    // The stack engine windows rows from the scroll position, and the static
    // header follows the horizontal one.
    const needsScrollTracking = (controller.options.layout ?? 'flow') === 'stack';
    if (needsScrollTracking && !this.scrollHandler) {
      this.scrollHandler = () => {
        this.bodyScrollLeft = scroller.scrollLeft;
        controller.pipeline.setViewport({
          ...controller.pipeline.viewport,
          scrollOffset: scroller.scrollTop,
        });
      };
      scroller.addEventListener('scroll', this.scrollHandler, { passive: true });
    }
  }

  private dispatchReady(): void {
    if (this.readyDispatched || !this.controller) return;
    this.readyDispatched = true;
    this.emit(GRID_EVENTS.READY, { api: this.controller.api });
  }

  private emit(type: string, detail: unknown): void {
    if (type === 'ls-grid-scroll-to-row') {
      this.scrollToRow((detail as { id: string }).id);
      return;
    }
    // Hidden from the manifest analyser, which reads the variable as the name
    // and documents an event called `type`. The names are in `@fires` above.
    /** @ignore */
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  private scrollToRow(id: string): void {
    const scroller = this.scrollerRef.value;
    const layout = this.controller?.layout.get();
    if (!scroller || !layout) return;

    const instance = layout.instances.find((candidate) =>
      candidate.rows.some((row) => row.rowId === id),
    );
    if (!instance) return;

    if ((this.controller?.options.layout ?? 'flow') === 'stack') {
      scroller.scrollTop = instance.offset;
    } else {
      scroller.scrollLeft = instance.offset;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid': Grid;
  }
}
