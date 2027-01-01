import * as tokens from '@lime-soda/tokens/grid';
import { AppliedDecorations } from './applied-decorations.js';
import { spannedColumns } from '../columns/col-span.js';
import { CELL_PARTS, forwardedParts } from './part-forwarding.js';
import { consume, provide } from '@lit/context';
import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { RowContextValue, gridContext, rowContext } from '../context/index.js';
import type { GridController } from '../controller/grid-controller.js';
import type { DisplayRow } from '../layout/types.js';
import { SignalWatcher } from '../reactive/index.js';

/**
 * One display row.
 *
 * A subgrid across the whole instance, which is what keeps columns aligned across
 * every row without any measurement. Its background shows through the cells, so that
 * is where a row is painted.
 *
 * The element holds no subscriptions: the row context reads a signal and Lit handles
 * the rest.
 *
 * @csspart cell - One cell
 *
 * @customElement ls-grid-row
 */
export class GridRow extends SignalWatcher(LitElement) {
  static override styles = css`
    :host {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
      /* Not see-through, so that a cell a module pins over others can inherit it. */
      background: ${tokens.instance.background};
    }

    /* Tracking a row across a monitor-wide grid is the whole reason this exists. */
    :host(:hover) {
      background: ${tokens.row.backgroundHover};
    }

    /* Set by the selection module. */
    :host(.ls-grid-row-selected) {
      background: ${tokens.row.backgroundSelected};
    }

    /*
     * The last row of a container draws no separator beneath it.
     *
     * A cell's bottom border separates one row from the next, so on the final
     * row it has nothing to separate — and it lands exactly where the instance
     * draws its own bottom edge. Two lines a pixel apart read as one thick,
     * slightly wrong one, at the foot of every instance and of the stack
     * layout's body.
     *
     * Written from out here rather than in the cell, which cannot know where it
     * sits: an outer rule beats the cell's own :host, and a row does know it is
     * last.
     *
     * The sticky band is the exception, and says so. Its last row is not at a
     * container edge — it floats over the body, and that separator is the only
     * thing dividing the pinned heading from the rows moving under it.
     */
    :host(:last-of-type:not([sticky])) ls-grid-cell {
      border-bottom: none;
    }
  `;

  @property({ attribute: false })
  accessor row!: DisplayRow;

  /** 1-based position within this instance, the header row being 1. */
  @property({ attribute: false })
  accessor rowIndex = 0;

  /** Set by a sticky band, which keeps its separator. See the styles above. */
  @property({ type: Boolean, reflect: true })
  accessor sticky = false;

  @consume({ context: gridContext, subscribe: true })
  accessor grid: GridController | undefined;

  @provide({ context: rowContext })
  accessor rowValue: RowContextValue | undefined;

  private readonly applied = new AppliedDecorations(this);

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('role', 'row');
  }

  override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (!this.grid) return;
    // Rebuilt only when the row identity changes: the context object stays stable
    // across ticks, so consumers are not re-provided on every price change.
    if (changed.has('row') || changed.has('grid') || this.rowValue === undefined) {
      this.rowValue = new RowContextValue(this.grid.pipeline.store, this.row);
    }
  }

  override render(): unknown {
    // A repeat carries no index and is hidden from screen readers: it is the same
    // row appearing again at the top of a continuation, and reading it twice
    // would be a lie about how many rows there are. It still answers the mouse,
    // as the row it copies may be scrolled out of reach. Not `inert`, which would
    // stop that, and no need of it: the grid never gives a repeat focus.
    if (this.rowIndex > 0) {
      this.setAttribute('aria-rowindex', String(this.rowIndex));
      this.removeAttribute('aria-hidden');
    } else {
      this.removeAttribute('aria-rowindex');
      this.setAttribute('aria-hidden', 'true');
    }

    const grid = this.grid;
    if (!grid || !this.rowValue) return nothing;

    grid.registry.version.get();

    const node = this.rowValue.node;
    const decorations = grid.registry.rowDecorations({ row: this.row, node });
    this.applied.apply(decorations);

    // What is for the cells reaches them as classes and custom properties.
    const cellClasses = decorations.flatMap((d) => d.cellClasses ?? []).join(' ');
    const cellProperties = Object.assign(
      {},
      ...decorations.map((d) => d.cellCustomProperties ?? {}),
    ) as Record<string, string>;

    // Spans are resolved per row, so a group heading can cover the grid while
    // the instrument below it does not. Columns a span covers render no cell.
    const laidOut = spannedColumns(grid.columns.get(), this.row, node);

    return repeat(
      laidOut,
      ({ column }) => column.colId,
      ({ column, span }) =>
        html`<ls-grid-cell
          part="cell"
          exportparts=${forwardedParts(CELL_PARTS, grid.registry.moduleParts())}
          role="gridcell"
          aria-colindex=${column.index + 1}
          aria-colspan=${span > 1 ? span : nothing}
          class=${cellClasses}
          style=${styleMap(
            span > 1 ? { ...cellProperties, gridColumn: `span ${span}` } : cellProperties,
          )}
          .column=${column}
        ></ls-grid-cell>`,
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid-row': GridRow;
  }
}
