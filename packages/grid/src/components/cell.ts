import * as tokens from '@lime-soda/tokens/grid';
import { consume } from '@lit/context';
import { css, html, nothing } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { formatCellValue, getCellValue } from '../columns/resolve-columns.js';
import { type RowContextValue, rowContext } from '../context/index.js';
import type { CellPosition } from '../controller/focus-controller.js';
import { elementTag } from './element-tag.js';
import { FocusableCell } from './focusable-cell.js';
import { NONE, forwardedParts } from './part-forwarding.js';

/**
 * One column of one row.
 *
 * Renders `valueGetter` → `valueFormatter` → `cellRenderer`, and lets modules
 * bracket that content without owning it. Being a SignalWatcher is what keeps a
 * price tick cheap: the cell reads its row's signal during render, so a change
 * repaints this cell and touches nothing above it.
 *
 * @csspart cell-content - A cell's content, inside its padding
 *
 * @customElement ls-grid-cell
 */
export class GridCell extends FocusableCell {
  static override styles = [
    FocusableCell.focusStyles,
    css`
      :host {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        overflow: hidden;
        padding: ${tokens.cell.padding};
        border-right: ${tokens.cell.border};
        border-bottom: ${tokens.cell.border};
        color: ${tokens.cell.text};
        font-variant-numeric: ${tokens.cell.numericVariant};
      }

      /*
     * The column rule runs the height of the grid, not just the heading.
     *
     * Headings carried one and the cells beneath them did not, so the columns
     * were ruled apart for forty pixels and then dissolved — which reads as a
     * header belonging to a different table from its body. This is the same
     * rule the heading draws, in the same token.
     *
     * The last column stops, as the last heading does: past it is the
     * instance's own edge, and a rule there would be a second line against it.
     */
      :host(:last-of-type) {
        border-right: none;
      }

      /*
     * Which edge the value sits against, from the column's value type.
     *
     * Without it a column of prices would read down its left edge.
     */
      :host([data-align='end']) {
        justify-content: flex-end;
        text-align: right;
      }

      :host([data-align='center']) {
        justify-content: center;
        text-align: center;
      }

      /*
     * A custom element renderer owns the whole cell, so the cell stops reserving
     * its own gutter. Without this a depth bar cannot reach the cell edges and a
     * checkbox cannot sit centred in a narrow column — 16px of padding leaves
     * nothing to centre a 13px control in.
     */
      :host([data-ls-grid-renderer]) {
        padding: 0;
      }

      :host([data-focused]) {
        isolation: isolate;
      }

      /* Beneath the ring, which a renderer with a background would paint over. */
      :host([data-focused]) .renderer {
        z-index: -1;
      }

      /* Plain values: single line, ellipsised, vertically centred by the host. */
      .content {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        min-width: 0;
        flex: 1;
      }

      /*
     * A custom renderer owns its box instead, stretched to the full row height.
     * Otherwise a renderer drawing a bar or a background resolves its own
     * height: 100% against a text-height parent and collapses to nothing.
     */
      .renderer {
        flex: 1;
        min-width: 0;
        align-self: stretch;
        position: relative;
        overflow: hidden;
      }

      .affix {
        display: flex;
        align-items: center;
        flex: 0 0 auto;
      }
    `,
  ];

  @consume({ context: rowContext, subscribe: true })
  accessor row: RowContextValue | undefined;

  protected get position(): CellPosition | undefined {
    const instanceId = this.instance?.id;
    const rowKey = this.row?.displayRow.id;
    if (instanceId === undefined || rowKey === undefined || !this.column) return undefined;
    return { instanceId, rowKey, colId: this.column.colId, section: 'body' };
  }

  override render(): unknown {
    const node = this.row?.node;
    if (!node || !this.column) return nothing;

    // See ls-grid-header-cell: keeps module-contributed decorations current.
    this.grid?.registry.version.get();

    this.reflect();

    const value = getCellValue(this.column, node);
    const decorations =
      this.grid?.registry.cellDecorations({
        row: this.row!.displayRow,
        node,
        column: this.column,
        value,
      }) ?? [];

    this.applied.apply(decorations);
    this.pendingEffects = decorations
      .map((decoration) => decoration.onRendered)
      .filter((fn): fn is (cell: HTMLElement) => void => fn !== undefined);

    // A module may have taken the cell over — an open editor is the case this
    // exists for. Asked before the column's own renderer, because the point is
    // to replace what the column would otherwise show.
    const claimed = this.grid?.registry.cellContent({
      row: this.row!.displayRow,
      node,
      column: this.column,
      value,
    });

    // Whatever owns the box gets the whole box. An element renderer already did;
    // so does a module that has claimed the cell, and for the same reason given
    // on `.renderer` below — an editor stretched to a text-height parent
    // collapses to text height and sits floating in the middle of the row.
    const ownsBox = claimed != null || typeof this.column.cellRenderer === 'string';
    const hasRenderer = claimed != null || this.column.cellRenderer !== undefined;
    // Element renderers own their box; function renderers and plain values are
    // content and keep the cell's gutter.
    this.toggleAttribute('data-ls-grid-renderer', ownsBox);

    return html`
      ${decorations.map((d) => (d.prefix ? html`<span class="affix">${d.prefix}</span>` : nothing))}
      <span class=${hasRenderer ? 'renderer' : 'content'} part="cell-content">
        ${claimed ?? this.renderContent(value, node)}
      </span>
      ${decorations.map((d) => (d.suffix ? html`<span class="affix">${d.suffix}</span>` : nothing))}
    `;
  }

  private renderContent(value: unknown, node: NonNullable<RowContextValue['node']>): unknown {
    const renderer = this.column.cellRenderer;

    if (typeof renderer === 'string') {
      // A custom element renderer receives nothing but its params: it reads the
      // row and column off the contexts this cell already provides.
      //
      // A renderer is a shadow root of its own, so anything it marks with
      // `part` is a boundary further from the page than the cell is. Module
      // parts are forwarded because they are declared and therefore known; a
      // consumer's own renderer has to export its parts itself.
      const tag = elementTag(renderer, 'cellRenderer');
      return staticHtml`<${tag}
        exportparts=${forwardedParts(NONE, this.grid?.registry.moduleParts() ?? NONE)}
        .params=${this.column.cellRendererParams ?? {}}
      ></${tag}>`;
    }

    if (typeof renderer === 'function') {
      return renderer({ value, data: node.data, node, column: this.column });
    }

    return formatCellValue(this.column, node);
  }

  private pendingEffects: ((cell: HTMLElement) => void)[] = [];

  override connectedCallback(): void {
    super.connectedCallback();
    // A grid whose rows contain unroled elements is not a grid: the cells have
    // to say what they are or assistive tech reads a row of nothing. Set here
    // rather than in render so it is true before the first paint, matching the
    // row and the header cell.
    this.setAttribute('role', 'gridcell');
  }

  override updated(): void {
    // Run after the DOM settles, so a module measuring or animating sees the
    // finished cell rather than the one being replaced.
    const effects = this.pendingEffects;
    this.pendingEffects = [];
    for (const effect of effects) effect(this);
    super.updated();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid-cell': GridCell;
  }
}
