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
import { INSTANCE_PARTS, forwardedParts } from './part-forwarding.js';
import { SignalWatcher } from '../reactive/index.js';
import { isRepeat } from '../layout/is-repeat.js';
import type { DisplayRow, LayoutInstance } from '../layout/types.js';
import { InstanceVirtualizer } from '../virtualize/instance-virtualizer.js';

/**
 * The grid host.
 *
 * Owns the controller, provides it on a context, measures the container, and
 * decides which instances are worth rendering. Everything below reads from the
 * context, so nothing is drilled down the tree.
 *
 * @slot empty - What to show when there are no rows, in place of "No rows to show"
 *
 * @csspart scroller - The scrolling viewport
 * @csspart empty - The message shown when there are no rows
 * @csspart not-shown - How many rows `maxInstances` leaves out, after the last block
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
 * @csspart tree-expander - The expand/collapse control (tree module)
 * @csspart sort-indicator - The sort direction arrow (sort module)
 * @csspart selection-checkbox - A selection checkbox (selection module)
 * @csspart cell-editor - The input inside a cell being edited (edit module)
 *
 * @fires ls-grid-ready - The grid is ready and its api can be used
 * @fires ls-grid-data-changed - A transaction was applied
 * @fires ls-grid-sort-changed - The sort model changed (sort module)
 * @fires ls-grid-filter-changed - A filter was set or cleared (filter module)
 * @fires ls-grid-expansion-changed - A row was expanded or collapsed (tree module)
 * @fires ls-grid-selection-changed - The selection changed (selection module)
 * @fires ls-grid-copy-failed - The clipboard refused a copy (clipboard module)
 * @fires ls-grid-cell-edit-started - An editor was opened (edit module)
 * @fires ls-grid-cell-edit-stopped - An editor was closed, committed or not (edit module)
 * @fires ls-grid-cell-edit-refused - An edit was not saved, as its value was not accepted (edit module)
 * @fires ls-grid-cell-value-changed - An edit wrote a value to the row (edit module)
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

      /* It has focus only while the focused cell is out of view. */
      :host(:focus) {
        outline: none;
      }

      /* Chrome above, scrolling body below. Only the body scrolls. */
      .viewport {
        position: relative;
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
        /* Or the browser scrolls after a row that a feed has moved in the order. */
        overflow-anchor: none;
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

      .not-shown {
        flex: 0 0 auto;
        align-self: center;
        padding: ${tokens.notShown.padding};
        color: ${tokens.notShown.text};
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

      /* Over the rows' place, whichever layout, and in view however wide it is. */
      .empty {
        position: absolute;
        inset: ${tokens.header.height} 0 0;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        padding: ${tokens.empty.padding};
        color: ${tokens.empty.text};
        text-align: center;
        /* It covers the scrollbar, and the headings scroll sideways with it. */
        pointer-events: none;
      }

      .empty ::slotted(*) {
        pointer-events: auto;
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

  /** The columns, the modules and every setting. Set a new object to change it. */
  @property({ attribute: false })
  accessor gridOptions: GridOptions<TData> | undefined;

  /** The rows. Setting it replaces them all; for a feed, use `api.applyTransaction`. */
  @property({ attribute: false })
  accessor rowData: readonly TData[] | undefined;

  /** @internal */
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
  private resizeObserver: ResizeObserver | undefined;
  // Explicit `| undefined` rather than `?`: exactOptionalPropertyTypes forbids
  // assigning undefined back to an optional property, and these are cleared on
  // teardown.
  private scrollHandler: (() => void) | undefined;
  private readyDispatched = false;
  /** Kept because the browser forgets it when the grid leaves the page. */
  private scrolledTo = { left: 0, top: 0 };

  /** The grid's methods. Throws until `gridOptions` has been set and the grid has rendered. */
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
        const { focus } = this.controller;
        focus.onMove = () => queueMicrotask(this.revealFocus);
        focus.onArrive = this.releaseFocus;
        focus.onRemove = this.holdFocus;
      }
    }

    // Also when the controller is new: the rows may have been set before the options.
    if (
      this.controller &&
      this.rowData &&
      (changed.has('rowData') || !this.controller.pipeline.store.loaded)
    ) {
      this.controller.pipeline.store.setRowData(this.rowData);
    }
  }

  /**
   * Starts measuring, once there is something to measure.
   *
   * Not in `firstUpdated`, as nothing is drawn until there are options, and a grid
   * that is put back in the page has to start again.
   */
  private observe(): void {
    const scroller = this.scrollerRef.value;
    if (!scroller || this.resizeObserver || !this.isConnected) return;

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
      {
        root: scroller,
        onInView: (id) => this.controller?.focus.setInView(id),
      },
    );
    // Drawn before there was anything to watch them with.
    for (const slot of scroller.querySelectorAll('.instance-slot')) this.virtualizer.observe(slot);
  }

  override updated(): void {
    this.observe();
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
  private readonly handleFocusIn = (event: FocusEvent): void => {
    const focus = this.controller?.focus;
    // Firefox makes anything that scrolls a tab stop. It is on the way to the cells.
    if (event.composedPath()[0] === this.scrollerRef.value) focus?.enter();
    focus?.setWithinGrid(true);
  };

  /**
   * Lets Shift-Tab out of the grid, past the scroller that Firefox would stop at.
   *
   * Only while the browser acts on the key. The scroller has no role, and with a
   * `tabindex` it would be told to screen readers as something between the grid
   * and its rows, which may not be there.
   */
  private skipScroller(): void {
    const scroller = this.scrollerRef.value;
    if (!scroller) return;
    scroller.tabIndex = -1;
    setTimeout(() => scroller.removeAttribute('tabindex'));
  }

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next !== null && this.contains(next as Node)) return;
    // Later, because this is also sent for a cell that is being taken away, and
    // then focus stays in the grid.
    queueMicrotask(() => {
      if (this.matches(':focus-within')) return;
      this.releaseFocus();
      this.controller?.focus.setWithinGrid(false);
    });
  };

  /**
   * Keeps focus when the cell that had it is taken away.
   *
   * Scrolling, sorting and removing rows all do that, and the browser would then
   * give focus to the page, where no key reaches the grid. The grid has it
   * until the cell, or the one in its place, is drawn.
   */
  private readonly holdFocus = (): void => {
    if (!this.isConnected || !this.controller?.focus.withinGrid.get()) return;
    if (this.matches(':focus-within')) return;
    // Only now: for as long as it is set, Tab skips everything inside.
    this.tabIndex = -1;
    this.focus({ preventScroll: true });
  };

  /**
   * Undoes what holding focus needed.
   *
   * Before a cell takes focus and not after, as Chrome blurs whatever is inside
   * an element that loses its `tabindex`.
   */
  private readonly releaseFocus = (): void => this.removeAttribute('tabindex');

  /** Scrolls to the focused cell's row, or to its block if that is not drawn. */
  private readonly revealFocus = (): void => {
    const position = this.controller?.focus.focused.get();
    const layout = this.controller?.layout.get();
    const scroller = this.scrollerRef.value;
    if (!position || !layout || !scroller) return;

    if (layout.list) {
      if (position.section === 'body') this.scrollList(position.rowKey);
      return;
    }
    // One that is drawn is scrolled to by the cell, which may need less.
    if (this.visibleInstances.has(position.instanceId)) return;
    const instance = layout.instances.find(({ id }) => id === position.instanceId);
    if (!instance) return;
    const { scrollLeft, clientWidth } = scroller;
    const end = instance.offset + instance.width - clientWidth;
    scroller.scrollLeft =
      instance.offset < scrollLeft ? instance.offset : Math.min(instance.offset, end);
  };

  override connectedCallback(): void {
    super.connectedCallback();
    // It may be back in the page, or have been moved within it.
    this.controller?.start();
    this.scrollerRef.value?.scrollTo({ ...this.scrolledTo, behavior: 'instant' });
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
    // Deferred, because moving an element disconnects it and connects it again
    // in the same task, which is nothing to stop for.
    queueMicrotask(() => {
      if (!this.isConnected) this.stop();
    });
  }

  /**
   * Lets go of everything outside the grid, so that it can be collected.
   *
   * The controller stays, with the rows, the settings and the api the application
   * holds, because a panel that is closed may be opened again.
   */
  private stop(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.sizeObserver?.disconnect();
    this.virtualizer?.disconnect();
    this.controller?.focus.setWithinGrid(false);
    this.controller?.stop();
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
    this.nameItself(controller.options.ariaLabel);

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
        ${this.isEmpty(layout) ? this.renderEmpty(controller) : nothing}
      </div>
    `;
  }

  /** Takes the name in the options, then one put on the element, then its own. */
  private nameItself(given: string | undefined): void {
    const current = this.getAttribute('aria-label');
    const isTheirs = current !== null && current !== this.ownName;
    if (given === undefined && isTheirs) return;
    this.ownName = given ?? 'Data grid';
    this.setAttribute('aria-label', this.ownName);
  }

  /** The name this gave itself, to tell it from one an application put there. */
  private ownName: string | undefined;

  /** Whether rows were given and none are shown. Before any are, they may be loading. */
  private isEmpty(layout: ReturnType<GridController<TData>['layout']['get']>): boolean {
    return (
      this.controller?.pipeline.store.loaded === true &&
      layout.instances.every((instance) => instance.rows.length === 0)
    );
  }

  /** In a row and a cell, as a grid may hold nothing else. */
  private renderEmpty(controller: GridController<TData>): unknown {
    return html`
      <div class="empty" part="empty" role="row">
        <div role="gridcell" aria-colspan=${controller.columns.get().length}>
          <div role="status"><slot name="empty">${controller.labels.noRows}</slot></div>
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
    return {
      [propertyOf(tokens.row.height)]: `${viewport.rowHeight}px`,
      [propertyOf(tokens.header.height)]: `${viewport.headerHeight}px`,
      [propertyOf(tokens.instance.gap)]: `${viewport.instanceGap}px`,
      '--_grid-scroll-left': `${this.bodyScrollLeft}px`,
      '--_grid-scrollbar-width': `${this.scrollbarWidth}px`,
    };
  }

  private renderFlow(layout: ReturnType<GridController<TData>['layout']['get']>): unknown {
    const height = this.controller?.pipeline.viewport.height ?? 0;

    const blocks = repeat(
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
    return html`${blocks}${layout.truncated ? this.renderNotShown(layout) : nothing}`;
  }

  /** Says how many rows `maxInstances` leaves out, so that nobody takes these for all. */
  private renderNotShown(layout: ReturnType<GridController<TData>['layout']['get']>): unknown {
    const controller = this.controller!;
    const last = layout.instances[layout.instances.length - 1];
    const shown = last ? last.firstRowIndex + last.rows.filter((row) => !isRepeat(row)).length : 0;
    const count = controller.pipeline.projector.rows.get().length - shown;

    // In a row and a cell, as a grid may hold nothing else.
    return html`
      <div class="not-shown" part="not-shown" role="row">
        <div role="gridcell" aria-colspan=${controller.columns.get().length}>
          ${controller.labels.notShown(count)}
        </div>
      </div>
    `;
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

  /** Offers a key to the modules first, so one can take it, then to navigation. */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const controller = this.controller;
    if (!controller) return;

    const handled = controller.registry.handleKeyDown(event) || controller.keyboard.handle(event);

    if (handled) {
      event.preventDefault();
      event.stopPropagation();
    } else if (event.key === 'Tab' && event.shiftKey) {
      this.skipScroller();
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

    if (!this.scrollHandler) {
      this.scrollHandler = () => {
        // Sent late for a grid that has been taken out of the page, where it is 0.
        if (!scroller.isConnected) return;
        this.scrolledTo = { left: scroller.scrollLeft, top: scroller.scrollTop };
        // The stack engine windows rows from the scroll position, and the static
        // header follows the horizontal one.
        if ((controller.options.layout ?? 'flow') !== 'stack') return;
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

    if (layout.list) {
      const scroll = () => this.scrollList(layout.list?.rows.find((row) => row.rowId === id)?.id);
      scroll();
      // Again once drawn, for a row that has just been added past the end.
      if (this.isUpdatePending) void this.updateComplete.then(scroll);
      return;
    }

    const instance = layout.instances.find((candidate) =>
      candidate.rows.some((row) => row.rowId === id),
    );
    if (instance) scroller.scrollLeft = instance.offset;
  }

  /** Scrolls a list as little as brings a row into view, clear of the pinned headings. */
  private scrollList(rowKey: string | undefined): void {
    const scroller = this.scrollerRef.value;
    const viewport = this.controller?.pipeline.viewport;
    const list = this.controller?.layout.get().list;
    const index = list?.rows.findIndex((row) => row.id === rowKey) ?? -1;
    const row = list?.rows[index];
    if (!scroller || !viewport || !list || !row) return;

    const top = list.offsets[index]!;
    const pinned = (row.repeatOnBreak?.length ?? 0) * viewport.rowHeight;
    const bottom = top + (row.height ?? viewport.rowHeight);
    if (top - pinned < scroller.scrollTop) scroller.scrollTop = top - pinned;
    else if (bottom > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = bottom - scroller.clientHeight;
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid': Grid;
  }
}
