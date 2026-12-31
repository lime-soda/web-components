import type {
  DisplayRow,
  LayoutEngine,
  LayoutInstance,
  LayoutResult,
  ViewportMetrics,
} from './types.js';

const DEFAULT_OVERSCAN = 4;

/**
 * Conventional vertical layout: one instance, scrolled down, with only the rows
 * near the viewport realised.
 *
 * Shipped for the cases a desk still wants a classic table — a blotter, a dialog —
 * without reaching for a second grid library. `offset` is the pixel position of the
 * first rendered row, so the host renders a spacer of that height above the window
 * and the scrollbar stays honest.
 */
export class StackLayoutEngine implements LayoutEngine {
  readonly id = 'stack';
  readonly followsScroll = true;

  layout(rows: readonly DisplayRow[], viewport: ViewportMetrics): LayoutResult {
    const usable = Math.max(viewport.rowHeight, viewport.height - viewport.headerHeight);
    const scrollOffset = Math.max(0, viewport.scrollOffset ?? 0);
    const overscan = viewport.overscan ?? DEFAULT_OVERSCAN;

    const { rowHeight } = viewport;
    const contentHeight = rows.length * rowHeight;
    const indexAt = (offset: number) =>
      Math.max(0, Math.min(Math.floor(offset / rowHeight), rows.length - 1));

    // The row at the scroll position, before overscan pulls the window earlier.
    // Its ancestors are what should stay pinned.
    const topVisible = indexAt(scrollOffset);
    const first = this.withOverscan(topVisible, -overscan, rows.length);
    const lastVisible = indexAt(scrollOffset + usable);
    const last = this.withOverscan(lastVisible + 1, overscan, rows.length);

    const windowed = rows.slice(first, last);
    // One even with no rows, so that there are headings.
    const instances: readonly LayoutInstance[] = [
      {
        id: 'instance-0',
        index: 0,
        rows: windowed,
        width: viewport.instanceWidth,
        height: contentHeight,
        offset: first * rowHeight,
        // The window's start is where these rows sit in the data.
        firstRowIndex: first,
      },
    ];

    // The chain applying at the top of the viewport.
    //
    // A heading is not in its own ancestor chain, so a heading arriving at the
    // top would pin nothing — and the band would blink out for exactly one row's
    // worth of scroll on every group boundary. Falling through to the next row
    // covers that: its chain ends in the heading that just arrived, so the band
    // switches from one group to the next with no gap between them.
    const stickyRows = rows[topVisible]?.repeatOnBreak ?? rows[topVisible + 1]?.repeatOnBreak ?? [];

    // Below the band, which is drawn over the rows behind it.
    const top = scrollOffset + stickyRows.length * rowHeight;
    const inView = Math.min(Math.ceil(top / rowHeight), rows.length - 1);

    return {
      instances,
      list: { rows, inView: Math.max(0, inView) },
      totalWidth: viewport.instanceWidth,
      totalHeight: contentHeight + viewport.headerHeight,
      truncated: false,
      stickyRows,
    };
  }

  private withOverscan(index: number, delta: number, length: number): number {
    return Math.min(length, Math.max(0, index + delta));
  }
}
