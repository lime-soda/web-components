import { isRepeat } from '../layout/is-repeat.js';
import type { DisplayRow, LayoutInstance, LayoutResult } from '../layout/types.js';
import { type ReadableSignal, type WritableSignal, computed, signal } from '../reactive/index.js';

/** Which band of an instance focus is in. */
export type FocusSection = 'header' | 'body';

/** Which cell has focus. Identified by instance because repeated rows share a rowId. */
export interface CellPosition {
  readonly instanceId: string;
  /** The DisplayRow's unique id, not its rowId. Empty for a header. */
  readonly rowKey: string;
  readonly colId: string;
  readonly section: FocusSection;
}

export type FocusEdge = 'rowStart' | 'rowEnd' | 'instanceStart' | 'instanceEnd';

/** Focus, as a module reads and moves it. Each move says whether there was anywhere to go. */
export interface GridFocus {
  /** The cell or heading with focus, or that had it last. */
  readonly focused: ReadableSignal<CellPosition | null>;
  /** The row at a position. */
  rowAt(position: CellPosition): DisplayRow | undefined;
  /** Moves to a cell or a heading. */
  focus(position: CellPosition | null): void;
  /** Moves up or down by rows, on into the next block. */
  moveRow(delta: number): boolean;
  /** Moves left or right by columns, on into the next block. */
  moveColumn(delta: number): boolean;
  /** Moves to the next or the last cell, on into the next row, as Tab does. */
  moveCell(delta: 1 | -1): boolean;
  /** Moves by a page of this many rows. */
  movePage(rows: number): boolean;
  /** Moves by whole blocks. */
  moveInstance(delta: number): boolean;
  /** Moves to an end of the row or of the block. */
  moveToEdge(edge: FocusEdge): boolean;
}

/**
 * Where focus is, and how it moves.
 *
 * Core owns this rather than a module because it is layout mechanics: only core
 * knows how instances and rows are arranged. `KeyboardNavigation` maps key
 * presses onto these calls and nothing more, so a module can add its own bindings
 * without reimplementing traversal.
 *
 * Movement follows the flow layout's reading order. Running off the bottom of an
 * instance continues at the top of the next one, because that is where the data
 * actually continues — not at the top of the same column.
 *
 * Headers are reachable, but only by moving backwards. Going down or forwards
 * lands on data every time: a header is a thing you go *up* to when you want it,
 * and stepping through one on the way to the next instance's rows would put a
 * stop in the path of the common movement for the sake of the rare one.
 */
export class FocusController implements GridFocus {
  private readonly position: WritableSignal<CellPosition | null> = signal<CellPosition | null>(
    null,
  );

  private readonly inside: WritableSignal<boolean> = signal(false);

  /** Told after focus is moved, so that the host can scroll to where it went. */
  onMove: (() => void) | undefined;
  /** Told when a cell is about to take the browser's focus. */
  onArrive: (() => void) | undefined;
  /** Told when a cell leaves the page, which may have been the one with focus. */
  onRemove: (() => void) | undefined;

  /**
   * Whether focus is on its way to a cell the reader moved to.
   *
   * Only then does the cell scroll itself into view. One that is drawn again as
   * the reader scrolls past takes focus back without stopping them.
   */
  revealing = false;

  /** Where the focused cell was last found, for when it is no longer there. */
  private seen = { row: 0, column: 0 };

  private readonly resolved = computed(() => this.resolve(this.position.get()));
  // Compared, or every cell would draw again whenever it is worked out.
  private readonly stop = computed(() => this.tabStop(), samePlace);

  constructor(
    private readonly getLayout: () => LayoutResult,
    // Only colId is ever read, so that is all this asks for. Taking the full
    // ResolvedColumn would drag TData variance in for no benefit.
    private readonly getColumns: () => readonly { readonly colId: string }[],
    /**
     * The columns a given row actually renders, spans collapsed.
     *
     * Focus has to agree with what was rendered or it lands on cells that do
     * not exist: a group row spanning the grid draws one cell, and arrowing
     * along the row beneath it must not stop three times inside that span.
     * Defaults to one column per column, which is every grid without spans.
     */
    private readonly getSpans: (
      row: DisplayRow,
    ) => readonly { colId: string; span: number }[] = () =>
      this.getColumns().map((column) => ({ colId: column.colId, span: 1 })),
    /**
     * Which instances are drawn, as opposed to laid out, and which is in view.
     *
     * The flow layout draws only those near the viewport, and a tab stop in one
     * that is not drawn is none at all.
     */
    private readonly drawing: {
      isDrawn: (instanceIndex: number) => boolean;
      inView: () => number;
    } = { isDrawn: () => true, inView: () => 0 },
  ) {}

  /**
   * The focused cell, among the rows and columns there are now.
   *
   * Sorting can move its row to another instance, and its row can be removed or
   * filtered out. Then it is the row that took its place, because the reader
   * should be able to carry on from where they were.
   */
  get focused(): ReadableSignal<CellPosition | null> {
    return this.resolved;
  }

  private resolve(position: CellPosition | null): CellPosition | null {
    if (position === null) return null;
    const instances = this.navigable();
    const columns = this.getColumns();
    const last = instances[instances.length - 1];
    if (!last || columns.length === 0) return position;

    const column = columns.findIndex(({ colId }) => colId === position.colId);
    if (column !== -1) this.seen.column = column;
    const colId = columns[Math.min(this.seen.column, columns.length - 1)]!.colId;

    if (position.section === 'header') {
      const { id } = instances.find((instance) => instance.id === position.instanceId) ?? last;
      return same(position, id, position.rowKey, colId);
    }

    let before = 0;
    let home: LayoutInstance | undefined;
    for (const instance of instances) {
      const index = indexOfRow(instance.rows, position.rowKey);
      if (index !== -1) {
        this.seen.row = before + index;
        home = instance;
        break;
      }
      before += instance.rows.length;
    }
    if (home) return same(position, home.id, position.rowKey, colId);

    // Gone. The rows after it have closed up, so the next is where it was.
    let index = this.seen.row;
    for (const instance of instances) {
      if (index < instance.rows.length || instance === last) {
        const row = nearestRealRow(instance.rows, Math.min(index, instance.rows.length - 1));
        if (!row) break;
        return {
          instanceId: instance.id,
          rowKey: row.id,
          colId: this.anchorFor(row, colId),
          section: 'body',
        };
      }
      index -= instance.rows.length;
    }
    return { instanceId: last.id, rowKey: '', colId, section: 'header' };
  }

  /** The instances with every row they stand for, drawn or not. */
  private navigable(): readonly LayoutInstance[] {
    const { instances, list } = this.getLayout();
    if (!list) return instances;
    if (this.whole?.rows !== list.rows || this.whole.id !== instances[0]?.id) {
      this.whole = instances[0] && { ...instances[0], rows: list.rows };
    }
    return this.whole ? [this.whole] : [];
  }

  private whole: LayoutInstance | undefined;

  /** How many rows focus can move through. */
  get rowCount(): number {
    return this.navigable().reduce((total, instance) => total + instance.rows.length, 0);
  }

  /** The row at a position, whether or not it is drawn. */
  rowAt(position: CellPosition): DisplayRow | undefined {
    const rows = this.navigable().find(({ id }) => id === position.instanceId)?.rows;
    return rows?.[indexOfRow(rows, position.rowKey)];
  }

  /**
   * Whether focus is inside the grid at all.
   *
   * Separate from the position, because they answer different questions. The
   * position is remembered when focus leaves — that is what lets Tab return to
   * the cell you left rather than to the first one — but a remembered position
   * is not a focused grid, and painting a ring on it claims focus that
   * something else holds.
   */
  get withinGrid(): ReadableSignal<boolean> {
    return this.inside;
  }

  /**
   * Gives a cell the browser's focus, for a cell that is where focus should be.
   *
   * It is scrolled to only when the reader moved there.
   */
  give(cell: HTMLElement): void {
    this.onArrive?.();
    cell.focus({ preventScroll: true });
    // Not left to `focus`, which does nothing for a cell that is partly in view.
    if (this.revealing) cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.revealing = false;
  }

  setWithinGrid(inside: boolean): void {
    this.inside.set(inside);
  }

  /**
   * Whether this cell is the grid's tab stop.
   *
   * Exactly one cell is tabbable at a time. Before anything has focus that is
   * the first body cell, which is how a user reaches the grid at all — without
   * it the grid had no tab stop, so no key press ever arrived and navigation
   * appeared not to exist.
   */
  isTabbable(instanceId: string, rowKey: string, colId: string): boolean {
    const stop = this.stop.get();
    return (
      stop !== null &&
      stop.section === 'body' &&
      stop.instanceId === instanceId &&
      stop.rowKey === rowKey &&
      stop.colId === colId
    );
  }

  /**
   * Whether this heading is the grid's tab stop.
   *
   * It is while it has focus, and when there are no rows to be the way in.
   */
  isHeaderTabbable(instanceId: string, colId: string): boolean {
    const stop = this.stop.get();
    return stop?.section === 'header' && stop.instanceId === instanceId && stop.colId === colId;
  }

  /**
   * Which cell carries the tab stop, which is not always the remembered one.
   *
   * Scrolling the flow layout far enough releases the instance focus was left
   * in. The position is kept — it is where Tab returns to once that instance is
   * on screen again — but it cannot be the tab stop while nothing renders it,
   * or the scroller holds no focusable content and a keyboard user cannot get
   * into what they are looking at.
   *
   * So the stop falls back to the first cell that is actually on screen, which
   * the first one drawn is not: a screenful is drawn ahead on either side. Tab
   * enters the grid where the reader has scrolled to, rather than hauling the
   * viewport back to a cell they deliberately scrolled away from.
   */
  private tabStop(): CellPosition | null {
    const position = this.focused.get();
    if (position !== null && this.isDrawn(position)) return position;

    const { instances, list } = this.getLayout();
    const instance = instances[this.drawing.inView()] ?? instances[0];
    const colId = this.getColumns()[0]?.colId;
    if (instance === undefined || colId === undefined) return null;
    const row = list ? list.rows[list.inView] : nearestRealRow(instance.rows, 0);
    return row
      ? { instanceId: instance.id, rowKey: row.id, colId, section: 'body' }
      : { instanceId: instance.id, rowKey: '', colId, section: 'header' };
  }

  /** Whether there is a cell on the page for this position. */
  private isDrawn({ instanceId, rowKey, section }: CellPosition): boolean {
    const { instances, list } = this.getLayout();
    const instance = instances.find(({ id }) => id === instanceId);
    if (!instance || (!list && !this.drawing.isDrawn(instance.index))) return false;
    return section === 'header' || indexOfRow(instance.rows, rowKey) !== -1;
  }

  isFocused(instanceId: string, rowKey: string, colId: string): boolean {
    const current = this.focused.get();
    return (
      current !== null &&
      current.section === 'body' &&
      current.instanceId === instanceId &&
      current.rowKey === rowKey &&
      current.colId === colId
    );
  }

  /** Whether the header cell of this column, in this instance, has focus. */
  isHeaderFocused(instanceId: string, colId: string): boolean {
    const current = this.focused.get();
    return (
      current !== null &&
      current.section === 'header' &&
      current.instanceId === instanceId &&
      current.colId === colId
    );
  }

  /** Puts focus on a cell. On a repeated heading, that is the heading it repeats. */
  focus(position: CellPosition | null): void {
    this.position.set(position && this.original(position));
  }

  private original(position: CellPosition): CellPosition {
    const row = position.section === 'body' ? this.rowAt(position) : undefined;
    if (!row || !isRepeat(row)) return position;
    for (const { id, rows } of this.navigable()) {
      const own = rows.find((candidate) => candidate.rowId === row.rowId && !isRepeat(candidate));
      if (own) return { ...position, instanceId: id, rowKey: own.id };
    }
    return position;
  }

  /** As {@link focus}, for a move the reader made, which is followed by scrolling there. */
  private moveTo(position: CellPosition): void {
    this.position.set(position);
    this.revealing = true;
    this.onMove?.();
  }

  /** Focuses a header cell, the way clicking one would. */
  focusHeader(instanceId: string, colId: string): void {
    this.position.set({ instanceId, rowKey: '', colId, section: 'header' });
  }

  /** Puts focus on the tab stop, as Tab does. */
  enter(): void {
    const stop = this.stop.get();
    if (!stop) return;
    this.position.set(stop);
    this.revealing = true;
  }

  clear(): void {
    this.position.set(null);
  }

  /** Focuses the first cell of the first instance. Used when focus enters the grid. */
  focusFirst(): void {
    const instance = this.navigable()[0];
    const column = this.getColumns()[0];
    const row = instance && nearestRealRow(instance.rows, 0);
    if (!instance || !column || !row) return;
    this.moveTo({
      instanceId: instance.id,
      rowKey: row.id,
      colId: column.colId,
      section: 'body',
    });
  }

  /**
   * Moves by whole rows, continuing into the next instance at either end.
   *
   * Upwards out of the first row enters this instance's header rather than the
   * previous instance, because the header is what sits above these rows.
   * Downwards never lands on a header at all.
   */
  moveRow(delta: number): boolean {
    const located = this.locate();
    if (!located) return false;

    const { instances, instanceIndex, colId } = located;

    if (located.section === 'header') {
      // Down out of a header is into its own rows; up is out of the instance
      // entirely, to the end of the one before it.
      if (delta > 0) return this.commit(instanceIndex, this.firstRealRow(instanceIndex), colId);

      const previous = instanceIndex - 1;
      const target = instances[previous];
      if (!target) return false;
      return this.commit(previous, target.rows.length - 1, colId);
    }

    let nextInstance = instanceIndex;
    let nextRow = located.rowIndex + delta;

    // A repeated ancestor is skipped in whichever direction we are travelling.
    // It is the same row already sitting in an earlier instance, so stopping on
    // it would visit one row of data twice.
    for (;;) {
      while (nextRow < 0 || nextRow >= (instances[nextInstance]?.rows.length ?? 0)) {
        if (nextRow < 0) return this.commitHeader(nextInstance, colId);

        const length = instances[nextInstance]!.rows.length;
        if (nextInstance === instances.length - 1) return false;
        nextInstance += 1;
        nextRow -= length;
      }

      if (!isRepeat(instances[nextInstance]?.rows[nextRow])) break;
      // Downwards steps past it; upwards keeps going and falls out of the top
      // of this instance, which is where the row it copies actually lives.
      nextRow += delta < 0 ? -1 : 1;
    }

    return this.commit(nextInstance, nextRow, colId);
  }

  /** Moves by columns, continuing into the adjacent instance at either edge. */
  moveColumn(delta: number): boolean {
    const located = this.locate();
    if (!located) return false;

    const columns = this.getColumns();
    const { instances, instanceIndex, rowIndex, colIndex, section } = located;

    // One step is one *cell*, which is not one column where a span covers
    // several: arrowing along the row under a group heading would otherwise
    // stop three times inside a heading that draws one cell.
    const row = section === 'header' ? undefined : instances[instanceIndex]?.rows[rowIndex];
    const next = row ? this.stepAcrossSpans(row, colIndex, delta) : colIndex + delta;

    if (next >= 0 && next < columns.length) {
      const colId = columns[next]!.colId;
      return section === 'header'
        ? this.commitHeader(instanceIndex, colId)
        : this.commit(instanceIndex, rowIndex, colId);
    }

    // Off the edge: carry into the neighbouring instance at the opposite edge,
    // keeping the same row so the eye follows the value across.
    const nextInstance = instanceIndex + (next < 0 ? -1 : 1);
    const target = instances[nextInstance];
    if (!target) return false;

    const wrappedColumn = next < 0 ? columns[columns.length - 1] : columns[0];
    if (!wrappedColumn) return false;

    // A header stays a header across the join: moving sideways is not a way
    // into or out of the data.
    if (section === 'header') return this.commitHeader(nextInstance, wrappedColumn.colId);

    const wrappedRow = Math.min(rowIndex, target.rows.length - 1);
    if (wrappedRow < 0) return false;
    return this.commit(nextInstance, wrappedRow, wrappedColumn.colId);
  }

  /**
   * Moves one cell in reading order: along the row, then on to the next row.
   *
   * What Tab means in a grid. Unlike the arrows, it does not stop at the end of
   * a row or the end of an instance — it carries on to the next, taking in the
   * header at the top of each because that is where reading order puts it.
   *
   * Returns false at the two ends of the grid, which is what lets Tab leave:
   * refusing to move means the key is not handled, so the browser takes focus
   * onward to whatever follows the grid rather than trapping the user in it.
   */
  moveCell(delta: 1 | -1): boolean {
    const located = this.locate();
    if (!located) return false;

    const columns = this.getColumns();
    const { instances, instanceIndex, rowIndex, colIndex, section } = located;
    const next = colIndex + delta;

    // Still within the row.
    if (next >= 0 && next < columns.length) {
      const colId = columns[next]!.colId;
      return section === 'header'
        ? this.commitHeader(instanceIndex, colId)
        : this.commit(instanceIndex, rowIndex, colId);
    }

    const first = columns[0]?.colId;
    const last = columns[columns.length - 1]?.colId;
    if (first === undefined || last === undefined) return false;

    if (delta > 0) {
      // Off the end of a header: into the rows it heads.
      if (section === 'header') return this.commit(instanceIndex, 0, first);

      const rows = instances[instanceIndex]?.rows.length ?? 0;
      if (rowIndex + 1 < rows) return this.commit(instanceIndex, rowIndex + 1, first);
      // Off the end of an instance: the next one begins with its header.
      return this.commitHeader(instanceIndex + 1, first);
    }

    // Backwards out of a header: the end of the instance before it.
    if (section === 'header') {
      const previous = instances[instanceIndex - 1];
      if (!previous) return false;
      return this.commit(instanceIndex - 1, previous.rows.length - 1, last);
    }

    if (rowIndex > 0) return this.commit(instanceIndex, rowIndex - 1, last);
    return this.commitHeader(instanceIndex, last);
  }

  /**
   * Moves by a number of rows, stopping at the first or last of them.
   *
   * For Page Up and Page Down in a layout that scrolls, where there is no other
   * instance to go to. False in one with several, so that they are gone to instead.
   */
  movePage(rows: number): boolean {
    const located = this.locate();
    if (!located || !this.getLayout().list) return false;
    if (located.section === 'header') return rows > 0 && this.moveRow(1);

    const { instances, instanceIndex, rowIndex, colId } = located;
    const last = (instances[instanceIndex]?.rows.length ?? 0) - 1;
    const target = Math.max(0, Math.min(last, rowIndex + rows));
    return target !== rowIndex && this.commit(instanceIndex, target, colId);
  }

  /** Jumps a whole instance, keeping the row and column. */
  moveInstance(delta: number): boolean {
    const located = this.locate();
    if (!located) return false;

    const target = located.instances[located.instanceIndex + delta];
    if (!target) return false;

    // Jumping never crosses between header and data: whichever band you set off
    // from is the one you arrive in.
    if (located.section === 'header') {
      return this.commitHeader(located.instanceIndex + delta, located.colId);
    }

    return this.commit(
      located.instanceIndex + delta,
      Math.min(located.rowIndex, target.rows.length - 1),
      located.colId,
    );
  }

  moveToEdge(edge: FocusEdge): boolean {
    const located = this.locate();
    if (!located) return false;

    const columns = this.getColumns();
    const { instances, instanceIndex, rowIndex, colId, section } = located;

    switch (edge) {
      case 'rowStart': {
        const target = columns[0]?.colId ?? colId;
        return section === 'header'
          ? this.commitHeader(instanceIndex, target)
          : this.commit(instanceIndex, rowIndex, target);
      }
      case 'rowEnd': {
        const target = columns[columns.length - 1]?.colId ?? colId;
        return section === 'header'
          ? this.commitHeader(instanceIndex, target)
          : this.commit(instanceIndex, rowIndex, target);
      }
      // Jumping to either end of the grid lands on data, like every other
      // forward movement.
      case 'instanceStart':
        return this.commit(0, 0, colId);
      case 'instanceEnd': {
        const last = instances.length - 1;
        return this.commit(last, (instances[last]?.rows.length ?? 1) - 1, colId);
      }
    }
  }

  /**
   * The first row of an instance that is not a repeated ancestor.
   *
   * Entering an instance from its header lands on data rather than on the
   * heading copied down from the instance before it.
   */
  private firstRealRow(instanceIndex: number): number {
    const rows = this.navigable()[instanceIndex]?.rows ?? [];
    const index = rows.findIndex((row) => !isRepeat(row));
    return index === -1 ? 0 : index;
  }

  private commit(instanceIndex: number, rowIndex: number, colId: string): boolean {
    const instance = this.navigable()[instanceIndex];
    // A repeat never has focus: the row it copies does.
    const row = instance && nearestRealRow(instance.rows, rowIndex);
    if (!instance || !row) return false;

    this.moveTo({
      instanceId: instance.id,
      rowKey: row.id,
      // Snapped to the cell that actually covers this column in this row. Moving
      // down a column into a row whose group heading spans it would otherwise
      // point at a cell that was never rendered.
      colId: this.anchorFor(row, colId),
      section: 'body',
    });
    return true;
  }

  /**
   * The column index one cell away, stepping over any span in between.
   *
   * Rightwards leaves from the end of the current cell; leftwards lands on the
   * *start* of the previous one, so a single press moves out of a span rather
   * than into the middle of it.
   */
  private stepAcrossSpans(row: DisplayRow, colIndex: number, delta: number): number {
    const spans = this.getSpans(row);

    let at = 0;
    const starts: number[] = [];
    for (const entry of spans) {
      starts.push(at);
      at += entry.span;
    }

    // The last cell starting at or before this column is the one covering it.
    // Not `findLastIndex`: the shared lib target is ES2022.
    let current = -1;
    for (let i = 0; i < starts.length; i += 1) {
      if (starts[i]! <= colIndex) current = i;
    }
    if (current === -1) return colIndex + delta;

    const target = current + delta;
    if (target < 0 || target >= starts.length) return delta < 0 ? -1 : at;
    return starts[target]!;
  }

  /** The colId of the cell covering `colId` in this row — itself, unless spanned. */
  private anchorFor(row: DisplayRow, colId: string): string {
    const columns = this.getColumns();
    const index = columns.findIndex((column) => column.colId === colId);
    if (index === -1) return colId;

    let at = 0;
    for (const entry of this.getSpans(row)) {
      if (index < at + entry.span) return entry.colId;
      at += entry.span;
    }
    return colId;
  }

  private commitHeader(instanceIndex: number, colId: string): boolean {
    const instance = this.navigable()[instanceIndex];
    if (!instance) return false;

    this.moveTo({ instanceId: instance.id, rowKey: '', colId, section: 'header' });
    return true;
  }

  private locate():
    | {
        instances: LayoutResult['instances'];
        instanceIndex: number;
        rowIndex: number;
        colIndex: number;
        colId: string;
        section: FocusSection;
      }
    | undefined {
    const current = this.focused.get();
    const instances = this.navigable();
    if (current === null) return undefined;

    const instanceIndex = instances.findIndex((instance) => instance.id === current.instanceId);
    if (instanceIndex === -1) return undefined;

    const colIndex = this.getColumns().findIndex((column) => column.colId === current.colId);
    if (colIndex === -1) return undefined;

    if (current.section === 'header') {
      // A header has no row of its own; -1 records that and is never used to
      // index, because every header path commits through `commitHeader`.
      return {
        instances,
        instanceIndex,
        rowIndex: -1,
        colIndex,
        colId: current.colId,
        section: 'header',
      };
    }

    const rowIndex = indexOfRow(instances[instanceIndex]!.rows, current.rowKey);
    if (rowIndex === -1) return undefined;

    return { instances, instanceIndex, rowIndex, colIndex, colId: current.colId, section: 'body' };
  }
}

/** The row at an index, or the first after it that is not a repeat, or else before. */
function nearestRealRow(rows: readonly DisplayRow[], index: number): DisplayRow | undefined {
  if (!isRepeat(rows[index])) return rows[index];
  return (
    rows.slice(index).find((row) => !isRepeat(row)) ??
    rows
      .slice(0, index)
      .reverse()
      .find((row) => !isRepeat(row))
  );
}

/** Each list's rows by id. Kept, as a long one is asked about at every key press. */
const rowIndices = new WeakMap<readonly DisplayRow[], ReadonlyMap<string, number>>();

function indexOfRow(rows: readonly DisplayRow[], id: string): number {
  let indices = rowIndices.get(rows);
  if (!indices) {
    indices = new Map(rows.map((row, index) => [row.id, index]));
    rowIndices.set(rows, indices);
  }
  return indices.get(id) ?? -1;
}

const samePlace = (a: CellPosition | null, b: CellPosition | null): boolean =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.instanceId === b.instanceId &&
    a.rowKey === b.rowKey &&
    a.colId === b.colId &&
    a.section === b.section);

/** The position itself when nothing about it has changed, so that nothing redraws. */
function same(
  position: CellPosition,
  instanceId: string,
  rowKey: string,
  colId: string,
): CellPosition {
  return position.instanceId === instanceId && position.colId === colId
    ? position
    : { ...position, instanceId, rowKey, colId };
}
