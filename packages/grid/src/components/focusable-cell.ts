import { consume, provide } from '@lit/context';
import { LitElement, css } from 'lit';
import { property } from 'lit/decorators.js';
import * as tokens from '@lime-soda/tokens/grid';
import type { ResolvedColumn } from '../columns/types.js';
import {
  type InstanceIdentity,
  columnContext,
  gridContext,
  instanceContext,
} from '../context/index.js';
import type { CellPosition } from '../controller/focus-controller.js';
import type { GridController } from '../controller/grid-controller.js';
import { type ReadableSignal, SignalWatcher, computed } from '../reactive/index.js';
import { adoptModuleStyles } from '../theme/adopt-module-styles.js';
import { AppliedDecorations } from './applied-decorations.js';

/**
 * What a cell and a heading have in common: a column, and a place focus can be.
 *
 * The grid tracks focus itself. An element here says where it is, and is given the
 * browser's focus when the grid's comes to it, or tells the grid when it is the
 * browser that moved first.
 */
export abstract class FocusableCell extends SignalWatcher(LitElement) {
  static focusStyles = css`
    /*
     * The grid's own focus, not the browser's :focus-visible.
     *
     * :focus-visible deliberately does not match a mouse click, so a cell
     * clicked into was focused — arrow keys moved from it, screen readers
     * followed it — while showing nothing at all.
     */
    :host([data-focused]) {
      outline: ${tokens.focus.width} ${tokens.focus.style} ${tokens.focus.color};
      outline-offset: calc(-1 * ${tokens.focus.width});
      /* Above the border of the block, which is drawn over its edge. */
      position: relative;
      z-index: 1;
    }
  `;

  @property({ attribute: false })
  accessor column!: ResolvedColumn;

  @consume({ context: gridContext, subscribe: true })
  accessor grid: GridController | undefined;

  @consume({ context: instanceContext, subscribe: true })
  accessor instance: InstanceIdentity | undefined;

  @provide({ context: columnContext })
  accessor providedColumn: ResolvedColumn | undefined;

  /** What modules have put on the element. */
  protected readonly applied = new AppliedDecorations(this);

  /** Where this is, for focus. Undefined until it has been given all that says so. */
  protected abstract readonly position: CellPosition | undefined;

  /**
   * Whether this is the tab stop, and whether it has focus.
   *
   * As answers of its own, so that it is drawn again only when one changes. Reading
   * where focus is would draw every cell each time it moved, and the tab stop moves
   * with every scroll.
   */
  private isTabStop!: ReadableSignal<boolean>;
  private hasFocus!: ReadableSignal<boolean>;

  override willUpdate(): void {
    this.providedColumn = this.column;

    // Made again, as what they compare with is not in signals.
    const { grid, position } = this;
    // The pinned band mirrors rows that are in the body already, so it shows focus
    // but is never a tab stop: two for one row would be one too many.
    const canBeTabStop = !this.instance?.pinned;
    this.isTabStop = computed(
      () => canBeTabStop && !!grid && !!position && grid.focus.isTabStop(position),
    );
    // Only while the grid has focus: a remembered position is where Tab would
    // return to, not somewhere that is focused now.
    this.hasFocus = computed(
      () => !!grid && !!position && grid.focus.isFocused(position) && grid.focus.withinGrid.get(),
    );
  }

  /** Puts on the element what its column and focus say of it. Called as it draws. */
  protected reflect(): void {
    // `start` is the default and needs no attribute, so the common column
    // carries nothing extra.
    if (this.column.align === 'start') this.removeAttribute('data-align');
    else this.setAttribute('data-align', this.column.align);

    this.tabIndex = this.isTabStop.get() ? 0 : -1;
    this.toggleAttribute('data-focused', this.hasFocus.get());
  }

  override firstUpdated(): void {
    // Module markup renders in this shadow root, where page CSS cannot reach it.
    adoptModuleStyles(this.shadowRoot, this.grid?.registry.moduleStyles() ?? []);
    this.addEventListener('focus', this.handleFocus);
  }

  override updated(): void {
    // Takes the browser's focus, so that a screen reader follows the grid's.
    if (this.hasFocus.get() && this.isConnected && !this.matches(':focus')) {
      this.grid?.focus.give(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.grid?.focus.onRemove?.();
  }

  /** Tabbing or clicking here moves the grid's focus, so the two never disagree. */
  private readonly handleFocus = (): void => {
    const { grid, position } = this;
    if (grid && position && !grid.focus.isFocused(position)) grid.focus.focus(position);
  };
}
