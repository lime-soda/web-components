import { nodeOf } from '../layout/node-of.js';
import type { GridPipeline } from '../pipeline/grid-pipeline.js';
import type { RowNode } from '../store/types.js';
import type { CellPosition, FocusController } from './focus-controller.js';

/** A row keyboard navigation is deciding whether to land on. */
export interface SkipRowParams<TData = unknown> {
  /** The row's id in the store. Repeats of an ancestor share it. */
  readonly rowId: string;
  /** Whatever the projection stages put there — `depth`, `isGroup`, and so on. */
  readonly meta: Readonly<Record<string, unknown>>;
  /** The row's data, absent for a row with no record behind it. */
  readonly node: RowNode<TData> | undefined;
}

export interface KeyboardOptions<TData = unknown> {
  /** Ctrl/Cmd + Left/Right jumps a whole instance. On by default. */
  instanceJump?: boolean;

  /**
   * Rows to pass over rather than land on — group headings, separators, or
   * whatever else a particular grid treats as scenery.
   *
   * There is deliberately no built-in notion of which rows those are. The
   * grid does not know what a parent row is, and giving it a `skipParentRows`
   * flag would teach it: it would have to read `meta.depth` or
   * `meta.hasChildren`, conventions that belong to whichever module produced
   * the hierarchy. The
   * predicate comes from the consumer, who knows what their rows mean, and this
   * stays a mapping from keys onto movement.
   *
   * Applies to movement between rows — arrows, page keys, instance jumps —
   * and not to movement along one, since that never changes row. Headers are
   * never offered to it: a header is not a row.
   *
   * Tab is exempt. It walks every cell in reading order, and a row Tab could
   * not reach would be a row no keyboard could reach.
   *
   * With every candidate skipped, the movement is refused and focus stays put.
   */
  skipRow?: ((params: SkipRowParams<TData>) => boolean) | undefined;
}

/**
 * Keyboard navigation, which is core because the role is.
 *
 * The grid announces `role="grid"` (or `treegrid`), and the ARIA pattern for
 * those roles requires arrow keys to move around it. A grid without them would
 * make a promise to a screen reader that it does not keep.
 *
 * It maps keys onto the focus controller and does nothing else. Modules are
 * offered every key first, so one can take a key for itself: an editor claims
 * Enter, and a desk that wants vim keys can write a module that adds them.
 */
export class KeyboardNavigation<TData = unknown> {
  constructor(
    private readonly focus: FocusController,
    private readonly pipeline: GridPipeline<TData>,
    private readonly options: () => KeyboardOptions<TData>,
  ) {}

  /** Moves focus for a key. False when the key is not one that moves it. */
  handle(event: KeyboardEvent): boolean {
    const { focus } = this;

    // Nothing focused yet: the first navigation key enters the grid at its start.
    if (focus.focused.get() === null && NAVIGATION_KEYS.has(event.key)) {
      focus.focusFirst();
      // The landing spot is subject to the same rule as any other.
      if (this.shouldSkip(focus.focused.get())) this.settle(1);
      return true;
    }

    const jump = (this.options().instanceJump ?? true) && (event.ctrlKey || event.metaKey);

    switch (event.key) {
      case 'ArrowDown':
        return this.step(1);
      case 'ArrowUp':
        return this.step(-1);
      case 'ArrowRight':
        return jump ? this.jump(1) : focus.moveColumn(1);
      case 'ArrowLeft':
        return jump ? this.jump(-1) : focus.moveColumn(-1);
      case 'Home':
        // Along a row, nothing is skipped; to the grid's start, settle inwards.
        return jump ? this.edge('instanceStart', 1) : focus.moveToEdge('rowStart');
      case 'End':
        return jump ? this.edge('instanceEnd', -1) : focus.moveToEdge('rowEnd');
      case 'PageDown':
        return this.page(1);
      case 'PageUp':
        return this.page(-1);
      // Reading order, and deliberately able to run out: at either end of the
      // grid this returns false, the key goes unhandled, and the browser moves
      // focus to whatever follows. A grid you cannot Tab out of is a
      // keyboard trap, which fails WCAG 2.1.2.
      case 'Tab':
        // Deliberately not subject to `skipRow`: that is about where the arrows
        // come to rest, and a row Tab could not reach would be a row a keyboard
        // could not reach at all.
        return focus.moveCell(event.shiftKey ? -1 : 1);
      case 'Escape':
        focus.clear();
        return true;
      default:
        return false;
    }
  }

  /**
   * Moves by rows, passing over any the consumer skips.
   *
   * Restores the starting position if every candidate in that direction is
   * skipped, so a refused movement leaves focus where it was rather than
   * halfway through the rows it rejected.
   */
  private step(delta: 1 | -1): boolean {
    const { focus } = this;
    if (!this.options().skipRow) return focus.moveRow(delta);

    const start = focus.focused.get();
    if (!focus.moveRow(delta)) return false;
    if (this.settle(delta)) return true;

    focus.focus(start);
    return false;
  }

  /**
   * Moves by a viewport of rows.
   *
   * An instance is exactly that in the flow layout, so there it is the same as
   * jumping one. A list that scrolls keeps one row in view from the page before.
   */
  private page(delta: 1 | -1): boolean {
    const { focus } = this;
    const { height, rowHeight } = this.pipeline.viewport;
    const start = focus.focused.get();
    if (!focus.movePage(delta * Math.max(1, Math.floor(height / rowHeight) - 1))) {
      return this.jump(delta);
    }
    if (this.settle(delta) || this.settle(delta === 1 ? -1 : 1)) return true;

    focus.focus(start);
    return false;
  }

  /** Jumps an instance, then settles onto a row that is not skipped. */
  private jump(delta: 1 | -1): boolean {
    const { focus } = this;
    const start = focus.focused.get();
    if (!focus.moveInstance(delta)) return false;
    if (this.settle(delta)) return true;

    focus.focus(start);
    return false;
  }

  /** Moves to an edge of the grid, then settles inwards. */
  private edge(to: 'instanceStart' | 'instanceEnd', inwards: 1 | -1): boolean {
    const { focus } = this;
    const start = focus.focused.get();
    if (!focus.moveToEdge(to)) return false;
    if (this.settle(inwards)) return true;

    focus.focus(start);
    return false;
  }

  /**
   * Steps in one direction until the current position is not skipped.
   *
   * Bounded by the number of rows laid out, which is the most steps that could
   * ever be needed — a predicate that skips everything therefore costs one pass
   * rather than looping.
   */
  private settle(delta: 1 | -1): boolean {
    const { focus } = this;
    let remaining = this.focus.rowCount;
    while (this.shouldSkip(focus.focused.get())) {
      if (remaining-- <= 0) return false;
      if (!focus.moveRow(delta)) return false;
    }
    return true;
  }

  private shouldSkip(position: CellPosition | null): boolean {
    const skip = this.options().skipRow;
    if (!skip || position === null) return false;
    // A header is not a row, so it is never a candidate.
    if (position.section === 'header') return false;

    const row = this.focus.rowAt(position);
    if (!row) return false;

    return skip({
      rowId: row.rowId,
      meta: row.meta ?? {},
      node: nodeOf(row, this.pipeline.store.getRowNode(row.rowId)),
    });
  }
}

const NAVIGATION_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageDown',
  'PageUp',
]);
