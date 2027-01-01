import { describe, expect, it } from 'vite-plus/test';
import type { DisplayRow, LayoutEngine, LayoutResult, ViewportMetrics } from '../layout/types.js';
import { FlowLayoutEngine } from '../layout/flow-layout-engine.js';
import { StackLayoutEngine } from '../layout/stack-layout-engine.js';
import { signal } from '../reactive/index.js';
import { FocusController } from './focus-controller.js';
import type { CellPosition } from './focus-controller.js';

const heading = (instanceId: string, colId: string): CellPosition => ({
  instanceId,
  rowKey: '',
  colId,
  section: 'header',
});
const cell = (instanceId: string, rowKey: string, colId: string): CellPosition => ({
  instanceId,
  rowKey,
  colId,
  section: 'body',
});

const columns = [{ colId: 'a' }, { colId: 'b' }, { colId: 'c' }];

const VIEWPORT: ViewportMetrics = {
  width: 900,
  height: 360,
  rowHeight: 32,
  headerHeight: 40,
  instanceWidth: 300,
  instanceGap: 0,
};

/** Three instances of 10 rows, laid out by the real engine. */
const buildLayout = (rowCount: number): LayoutResult => {
  const rows: DisplayRow[] = Array.from({ length: rowCount }, (_, i) => ({
    id: `r${i}`,
    rowId: `r${i}`,
  }));
  return new FlowLayoutEngine().layout(rows, VIEWPORT);
};

const setup = (rowCount = 25) => {
  const layout = buildLayout(rowCount);
  const drawn = signal<readonly number[]>(layout.instances.map(({ index }) => index));
  const inView = signal(0);
  const focus = new FocusController(
    () => layout,
    () => columns,
    undefined,
    { isDrawn: (index) => drawn.get().includes(index), inView: () => inView.get() },
  );
  /** Draws only these blocks, with the first of them in view unless another is given. */
  const draw = (indices: readonly number[], looking = indices[0]!) => {
    drawn.set(indices);
    inView.set(looking);
  };
  return { focus, layout, draw };
};

const at = (focus: FocusController) => {
  const position = focus.focused.get();
  return position === null ? null : `${position.instanceId}/${position.rowKey}/${position.colId}`;
};

describe('FocusController headers', () => {
  /**
   * Headers are reachable, but only backwards. Forward movement is the common
   * one, and stepping through a header on the way to the next instance's rows
   * would put a stop in its path for the sake of the rare case.
   */

  it('goes up from the first row into the header', () => {
    const { focus } = setup();
    focus.focus({ instanceId: 'instance-0', rowKey: 'r0', colId: 'b', section: 'body' });

    expect(focus.moveRow(-1)).toBe(true);

    expect(focus.focused.get()).toEqual({
      instanceId: 'instance-0',
      rowKey: '',
      colId: 'b',
      section: 'header',
    });
  });

  it('comes back down out of the header into the first row', () => {
    const { focus } = setup();
    focus.focus(heading('instance-0', 'b'));

    expect(focus.moveRow(1)).toBe(true);

    expect(at(focus)).toBe('instance-0/r0/b');
  });

  it('skips the header moving down into the next instance', () => {
    const { focus } = setup();
    focus.focus({ instanceId: 'instance-0', rowKey: 'r9', colId: 'a', section: 'body' });

    expect(focus.moveRow(1)).toBe(true);

    expect(focus.focused.get()?.section).toBe('body');
    expect(at(focus)).toBe('instance-1/r10/a');
  });

  it('leaves a header upwards into the previous instance last row', () => {
    const { focus } = setup();
    focus.focus(heading('instance-1', 'a'));

    expect(focus.moveRow(-1)).toBe(true);

    expect(at(focus)).toBe('instance-0/r9/a');
  });

  it('stops at the first instance header, with nothing above it', () => {
    const { focus } = setup();
    focus.focus(heading('instance-0', 'a'));

    expect(focus.moveRow(-1)).toBe(false);
  });

  it('moves across columns within the header', () => {
    const { focus } = setup();
    focus.focus(heading('instance-0', 'a'));

    expect(focus.moveColumn(1)).toBe(true);

    expect(focus.focused.get()).toMatchObject({ colId: 'b', section: 'header' });
  });

  it('stays in the header when columns wrap to the next instance', () => {
    const { focus } = setup();
    focus.focus(heading('instance-0', 'c'));

    expect(focus.moveColumn(1)).toBe(true);

    expect(focus.focused.get()).toMatchObject({
      instanceId: 'instance-1',
      colId: 'a',
      section: 'header',
    });
  });

  it('stays in the header when jumping instances', () => {
    const { focus } = setup();
    focus.focus(heading('instance-0', 'a'));

    expect(focus.moveInstance(1)).toBe(true);

    expect(focus.focused.get()).toMatchObject({ instanceId: 'instance-1', section: 'header' });
  });

  it('lands on data when jumping to either end of the grid', () => {
    const { focus } = setup();
    focus.focus(heading('instance-1', 'a'));

    expect(focus.moveToEdge('instanceStart')).toBe(true);

    expect(focus.focused.get()?.section).toBe('body');
  });

  it('is not the grid tab stop, which stays on the first body cell', () => {
    const { focus, layout } = setup();
    const firstRow = layout.instances[0]!.rows[0]!;

    expect(focus.isTabStop(cell('instance-0', firstRow.id, 'a'))).toBe(true);
    expect(focus.isFocused(heading('instance-0', 'a'))).toBe(false);
  });
});

describe('FocusController', () => {
  it('starts with nothing focused', () => {
    expect(setup().focus.focused.get()).toBeNull();
  });

  it('focuses the first cell of the first instance', () => {
    const { focus } = setup();

    focus.focusFirst();

    expect(at(focus)).toBe('instance-0/r0/a');
  });

  it('refuses to move with nothing focused', () => {
    expect(setup().focus.moveRow(1)).toBe(false);
  });

  describe('rows', () => {
    it('moves down within an instance', () => {
      const { focus } = setup();
      focus.focusFirst();

      expect(focus.moveRow(1)).toBe(true);
      expect(at(focus)).toBe('instance-0/r1/a');
    });

    it('continues into the next instance past the last row', () => {
      // The flow layout's reading order: data continues to the right, not at the
      // top of the same column.
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-0', rowKey: 'r9', colId: 'a', section: 'body' });

      expect(focus.moveRow(1)).toBe(true);
      expect(at(focus)).toBe('instance-1/r10/a');
    });

    it('enters the instance header above the first row', () => {
      // The header is what sits above these rows, so that is where up goes —
      // not sideways into the previous instance.
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r10', colId: 'a', section: 'body' });

      expect(focus.moveRow(-1)).toBe(true);
      expect(focus.focused.get()?.section).toBe('header');
      expect(at(focus)).toBe('instance-1//a');
    });

    it('stops above the first instance header, which is the real top', () => {
      const { focus } = setup();
      focus.focusFirst();

      // Up out of the first row is into the header, not refused.
      expect(focus.moveRow(-1)).toBe(true);
      expect(focus.focused.get()?.section).toBe('header');

      // Above that there is nothing.
      expect(focus.moveRow(-1)).toBe(false);
    });

    it('stops at the very end', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-2', rowKey: 'r24', colId: 'a', section: 'body' });

      expect(focus.moveRow(1)).toBe(false);
    });
  });

  describe('columns', () => {
    it('moves across columns', () => {
      const { focus } = setup();
      focus.focusFirst();

      expect(focus.moveColumn(1)).toBe(true);
      expect(at(focus)).toBe('instance-0/r0/b');
    });

    it('carries into the next instance past the last column', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-0', rowKey: 'r3', colId: 'c', section: 'body' });

      expect(focus.moveColumn(1)).toBe(true);
      // Same row, first column of the next instance.
      expect(at(focus)).toBe('instance-1/r13/a');
    });

    it('carries back into the previous instance before the first column', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r13', colId: 'a', section: 'body' });

      expect(focus.moveColumn(-1)).toBe(true);
      expect(at(focus)).toBe('instance-0/r3/c');
    });

    it('stops at the first column of the first instance', () => {
      const { focus } = setup();
      focus.focusFirst();

      expect(focus.moveColumn(-1)).toBe(false);
    });

    it('clamps the row when the neighbouring instance is shorter', () => {
      // 25 rows: the third instance holds only 5.
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r19', colId: 'c', section: 'body' });

      expect(focus.moveColumn(1)).toBe(true);
      expect(at(focus)).toBe('instance-2/r24/a');
    });
  });

  describe('instances', () => {
    it('jumps forward keeping row and column', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-0', rowKey: 'r2', colId: 'b', section: 'body' });

      expect(focus.moveInstance(1)).toBe(true);
      expect(at(focus)).toBe('instance-1/r12/b');
    });

    it('stops at the last instance', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-2', rowKey: 'r20', colId: 'a', section: 'body' });

      expect(focus.moveInstance(1)).toBe(false);
    });

    it('clamps into a shorter instance', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r19', colId: 'a', section: 'body' });

      expect(focus.moveInstance(1)).toBe(true);
      expect(at(focus)).toBe('instance-2/r24/a');
    });
  });

  describe('edges', () => {
    it('moves to the start and end of a row', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r12', colId: 'b', section: 'body' });

      focus.moveToEdge('rowEnd');
      expect(at(focus)).toBe('instance-1/r12/c');

      focus.moveToEdge('rowStart');
      expect(at(focus)).toBe('instance-1/r12/a');
    });

    it('moves to the very start and very end of the grid', () => {
      const { focus } = setup();
      focus.focus({ instanceId: 'instance-1', rowKey: 'r12', colId: 'b', section: 'body' });

      focus.moveToEdge('instanceEnd');
      expect(at(focus)).toBe('instance-2/r24/b');

      focus.moveToEdge('instanceStart');
      expect(at(focus)).toBe('instance-0/r0/b');
    });
  });

  describe('staleness', () => {
    /** A grid whose rows and columns can be changed under the reader. */
    const changing = (ids: string[], engine: LayoutEngine = new FlowLayoutEngine()) => {
      const layoutOf = (rowIds: string[]) =>
        engine.layout(
          rowIds.map((id) => ({ id, rowId: id })),
          { ...VIEWPORT, height: 136 },
        );
      const layout = signal(layoutOf(ids));
      const cols = signal(columns);
      const focus = new FocusController(
        () => layout.get(),
        () => cols.get(),
      );
      return {
        focus,
        setRows: (rowIds: string[]) => layout.set(layoutOf(rowIds)),
        setColumns: (...colIds: string[]) => cols.set(colIds.map((colId) => ({ colId }))),
      };
    };

    it('is on the row that took the place of one that went', () => {
      const { focus, setRows } = changing(['a', 'b', 'c', 'd', 'e']);
      focus.focus({ instanceId: 'instance-0', rowKey: 'c', colId: 'a', section: 'body' });
      focus.focused.get();

      setRows(['a', 'b', 'd', 'e']);
      expect(at(focus)).toBe('instance-0/d/a');

      setRows(['a']);
      expect(at(focus)).toBe('instance-0/a/a');
    });

    it('goes back to the row when it comes back', () => {
      const { focus, setRows } = changing(['a', 'b', 'c']);
      focus.focus({ instanceId: 'instance-0', rowKey: 'b', colId: 'a', section: 'body' });
      focus.focused.get();
      setRows(['a', 'c']);
      expect(at(focus)).toBe('instance-0/c/a');

      setRows(['c', 'a', 'b']);

      expect(at(focus)).toBe('instance-0/b/a');
    });

    it('follows a row into another instance', () => {
      const { focus, setRows } = changing(['a', 'b', 'c', 'd', 'e']);
      focus.focus({ instanceId: 'instance-0', rowKey: 'a', colId: 'a', section: 'body' });

      setRows(['e', 'd', 'c', 'b', 'a']);

      expect(at(focus)).toBe('instance-1/a/a');
    });

    it('is on a heading when there are no rows', () => {
      const { focus, setRows } = changing(['a', 'b']);
      focus.focus({ instanceId: 'instance-0', rowKey: 'b', colId: 'b', section: 'body' });

      setRows([]);

      expect(focus.focused.get()).toMatchObject({ section: 'header', colId: 'b' });
      expect(focus.isTabStop(heading('instance-0', 'b'))).toBe(true);
    });

    it('is on a column that is still there', () => {
      const { focus, setColumns } = changing(['a']);
      focus.focus({ instanceId: 'instance-0', rowKey: 'a', colId: 'c', section: 'body' });
      focus.focused.get();

      setColumns('a', 'b');

      expect(at(focus)).toBe('instance-0/a/b');
    });

    it('moves through rows a list has not drawn', () => {
      const { focus } = changing(
        Array.from({ length: 200 }, (_, i) => `r${i}`),
        new StackLayoutEngine(),
      );
      focus.focusFirst();

      focus.moveToEdge('instanceEnd');
      expect(at(focus)).toBe('instance-0/r199/a');
      expect(focus.movePage(1)).toBe(false);

      focus.movePage(-50);
      expect(at(focus)).toBe('instance-0/r149/a');
      // It has no cell, so the way in is one that has.
      expect(focus.isTabStop(cell('instance-0', 'r149', 'a'))).toBe(false);
      expect(focus.isTabStop(cell('instance-0', 'r0', 'a'))).toBe(true);
    });
  });

  it('reports which cell is focused', () => {
    const { focus } = setup();
    focus.focusFirst();

    expect(focus.isFocused(cell('instance-0', 'r0', 'a'))).toBe(true);
    expect(focus.isFocused(cell('instance-0', 'r0', 'b'))).toBe(false);
    expect(focus.isFocused(cell('instance-1', 'r0', 'a'))).toBe(false);
  });

  it('clears', () => {
    const { focus } = setup();
    focus.focusFirst();

    focus.clear();

    expect(focus.focused.get()).toBeNull();
  });
});

/**
 * The flow layout builds only the instances near the viewport, so most of what
 * the layout describes is not on the page. The tab stop is a single cell, and one
 * in a block that is not drawn is no tab stop at all: the scroller ends up with
 * no focusable content and a keyboard user cannot reach what is on screen.
 */
describe('FocusController with instances released', () => {
  it('starts at the first instance', () => {
    const { focus, layout } = setup();

    expect(focus.isTabStop(cell('instance-0', layout.instances[0]!.rows[0]!.id, 'a'))).toBe(true);
  });

  it('moves the tab stop to the first instance on screen', () => {
    const { focus, layout, draw } = setup();
    draw([1, 2]);

    expect(focus.isTabStop(cell('instance-0', layout.instances[0]!.rows[0]!.id, 'a'))).toBe(false);
    expect(focus.isTabStop(cell('instance-1', layout.instances[1]!.rows[0]!.id, 'a'))).toBe(true);
  });

  it('prefers the instance in view to one drawn ahead of it', () => {
    const { focus, layout, draw } = setup();
    draw([0, 1, 2], 1);

    expect(focus.isTabStop(cell('instance-0', layout.instances[0]!.rows[0]!.id, 'a'))).toBe(false);
    expect(focus.isTabStop(cell('instance-1', layout.instances[1]!.rows[0]!.id, 'a'))).toBe(true);
  });

  it('leaves the tab stop where focus is while that instance is on screen', () => {
    const { focus, layout, draw } = setup();
    const row = layout.instances[1]!.rows[3]!;
    focus.focus({ instanceId: 'instance-1', rowKey: row.id, colId: 'b', section: 'body' });
    draw([0, 1]);

    expect(focus.isTabStop(cell('instance-1', row.id, 'b'))).toBe(true);
    expect(focus.isTabStop(cell('instance-0', layout.instances[0]!.rows[0]!.id, 'a'))).toBe(false);
  });

  it('hands the tab stop to what is on screen once focus is scrolled away from', () => {
    // The whole point: scrolling releases the instance focus was left in, and
    // the grid must still be reachable by Tab.
    const { focus, layout, draw } = setup();
    focus.focus({ instanceId: 'instance-0', rowKey: 'r0', colId: 'a', section: 'body' });
    draw([2]);

    expect(focus.isTabStop(cell('instance-0', 'r0', 'a'))).toBe(false);
    expect(focus.isTabStop(cell('instance-2', layout.instances[2]!.rows[0]!.id, 'a'))).toBe(true);
  });

  it('remembers where focus was, so Tab returns there when it is back', () => {
    // The position is not discarded — only the tab stop moves.
    const { focus, draw } = setup();
    focus.focus({ instanceId: 'instance-0', rowKey: 'r0', colId: 'a', section: 'body' });

    draw([2]);
    draw([0, 1]);

    expect(at(focus)).toBe('instance-0/r0/a');
    expect(focus.isTabStop(cell('instance-0', 'r0', 'a'))).toBe(true);
  });

  it('gives no body cell the tab stop while a header on screen has focus', () => {
    const { focus, layout, draw } = setup();
    focus.focus(heading('instance-0', 'a'));
    draw([0, 1]);

    expect(focus.isTabStop(cell('instance-0', layout.instances[0]!.rows[0]!.id, 'a'))).toBe(false);
  });
});
