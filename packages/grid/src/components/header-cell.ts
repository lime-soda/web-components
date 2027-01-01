import * as tokens from '@lime-soda/tokens/grid';
import { css, html, nothing } from 'lit';
import type { CellPosition } from '../controller/focus-controller.js';
import { FocusableCell } from './focusable-cell.js';

/**
 * One column header.
 *
 * Core renders the label and nothing else. Sort indicators and other controls
 * arrive as module header slots, so a grid with neither module installed has a
 * header with no affordances rather than dead ones.
 *
 * @csspart header-label - A column heading's text
 * @csspart header-slots - Where modules add header controls
 *
 * @customElement ls-grid-header-cell
 */
export class GridHeaderCell extends FocusableCell {
  static override styles = [
    FocusableCell.focusStyles,
    css`
      :host {
        display: flex;
        align-items: center;
        gap: ${tokens.header.gap};
        box-sizing: border-box;
        padding: ${tokens.header.padding};
        height: 100%;
        background: ${tokens.header.background};
        border-bottom: ${tokens.header.divider};
        border-right: ${tokens.header.border};
        color: ${tokens.header.text};
        font-weight: ${tokens.header.fontWeight};
        font-size: ${tokens.header.fontSize};
        overflow: hidden;
      }

      :host(:last-of-type) {
        border-right: none;
      }

      /* A heading sits over its column, so it takes the same edge. */
      :host([data-align='end']) .label {
        justify-content: flex-end;
        text-align: right;
      }

      :host([data-align='center']) .label {
        justify-content: center;
        text-align: center;
      }

      /* No label to sit beside, so whatever a module contributed is centred. */
      :host([data-ls-grid-unnamed]) {
        justify-content: center;
        padding: 0;
      }

      .label {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        flex: 1;
        min-width: 0;
        align-self: stretch;
        display: flex;
        align-items: center;
      }

      /* Only when a module made the header do something. */
      .label.activatable {
        cursor: pointer;
        user-select: none;
      }

      .label.activatable:focus-visible {
        outline: ${tokens.focus.width} ${tokens.focus.style} ${tokens.focus.color};
        outline-offset: calc(-1 * ${tokens.focus.width});
      }

      .slots {
        display: flex;
        align-items: center;
        gap: ${tokens.header.labelGap};
        flex: 0 0 auto;
      }
    `,
  ];

  protected get position(): CellPosition | undefined {
    const instanceId = this.instance?.id;
    if (instanceId === undefined || !this.column) return undefined;
    return { instanceId, rowKey: '', colId: this.column.colId, section: 'header' };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute('role', 'columnheader');
  }

  override firstUpdated(): void {
    super.firstUpdated();
    this.addEventListener('keydown', this.handleKeyDown);
  }

  /** Enter and Space on the heading itself do what a click on its label does. */
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.composedPath()[0] !== this || !ACTIVATES.has(event.key)) return;
    if (this.activators.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    for (const activate of this.activators) activate(event);
  };

  private activators: ((event: Event) => void)[] = [];
  override render(): unknown {
    if (!this.column) return nothing;

    const registry = this.grid?.registry;
    // Subscribes this header to every module's state, so a sort indicator
    // appears the moment the model changes rather than on the next unrelated
    // repaint.
    registry?.version.get();

    this.setAttribute('aria-colindex', String(this.column.index + 1));

    // The column's name, and only that.
    //
    // A columnheader takes its name from its contents, so every control a
    // module puts in the header joins it: with sorting and column arranging
    // installed, "Price" was announced as "Price Move Price Resize Price".
    // Naming it explicitly stops the affordances describing the data.
    if (this.column.headerName) this.setAttribute('aria-label', this.column.headerName);
    else this.removeAttribute('aria-label');

    // Reached by arrowing up into it, so it is the grid's tab stop only while it
    // has focus, or when there are no rows. -1 keeps it focusable otherwise.
    this.reflect();

    const slots = registry?.headerSlots({ column: this.column }) ?? [];
    const decorations = registry?.headerDecorations({ column: this.column }) ?? [];

    this.applied.apply(decorations);

    const activators = decorations
      .map((decoration) => decoration.onActivate)
      .filter((fn): fn is (event: Event) => void => fn !== undefined);

    this.activators = activators;

    // A column with no name — a checkbox column, say — gets no label box at all,
    // so its slot content centres in the header instead of being pushed aside by
    // an empty flex:1 span.
    const unnamed = this.column.headerName === '';
    this.toggleAttribute('data-ls-grid-unnamed', unnamed);

    return html`
      ${
        unnamed
          ? nothing
          : html`<span
              class=${activators.length > 0 ? 'label activatable' : 'label'}
              part="header-label"
              title=${this.column.headerName}
              role=${activators.length > 0 ? 'button' : nothing}
              tabindex=${activators.length > 0 ? 0 : nothing}
              @click=${(event: Event) => activators.forEach((fn) => fn(event))}
              @keydown=${(event: KeyboardEvent) => {
                if (!ACTIVATES.has(event.key)) return;
                event.preventDefault();
                activators.forEach((fn) => fn(event));
              }}
            >
              ${this.column.headerName}
            </span>`
      }
      ${
        slots.length === 0 ? nothing : html`<span class="slots" part="header-slots">${slots}</span>`
      }
    `;
  }
}

/** The keys that press a button. */
const ACTIVATES: ReadonlySet<string> = new Set(['Enter', ' ']);

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid-header-cell': GridHeaderCell;
  }
}
