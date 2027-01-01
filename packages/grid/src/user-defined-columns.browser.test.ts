import { css, html } from 'lit';
import { afterEach, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '@lime-soda/grid/layouts';
import type {
  CellContext,
  CellDecoration,
  Grid,
  GridModule,
  GridOptions,
  HeaderDecoration,
  HeaderSlotContext,
  ModuleContext,
  ResolvedColumn,
} from '@lime-soda/grid';
import { SelectionModule } from '@lime-soda/grid/selection';

/**
 * Resizing and pinning columns, which the grid leaves to modules like these.
 *
 * Written from the package's public entry points alone, as an application would.
 */

interface Soda {
  id: string;
  [field: string]: unknown;
}

type Widths = Readonly<Record<string, number>>;

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnWidths?: Widths;
    pinnedColumns?: readonly string[];
  }
  interface GridState {
    columnWidths?: Widths;
  }
}

/** A handle in each heading to drag, and Alt with an arrow key to do the same. */
class ColumnWidthsModule implements GridModule<Soda, Widths> {
  readonly id = 'columnWidths';
  private widths: Widths = {};
  private context?: ModuleContext<Soda>;

  readonly styles = css`
    .resize-handle {
      align-self: stretch;
      width: var(--ls-size-space-4);
      cursor: col-resize;
      touch-action: none;
    }
  `;

  init(context: ModuleContext<Soda>): void {
    this.context = context;
  }

  configure(widths: Widths | undefined): void {
    this.widths = widths ?? {};
    this.context?.requestRender();
  }

  transformColumns(columns: readonly ResolvedColumn<Soda>[]): readonly ResolvedColumn<Soda>[] {
    return columns.map((column) => {
      const width = this.widths[column.colId];
      return width === undefined ? column : { ...column, width, sizing: 'fixed' };
    });
  }

  headerSlot({ column }: HeaderSlotContext<Soda>) {
    return html`<span
      class="resize-handle"
      @pointerdown=${(event: PointerEvent) => this.drag(event, column.colId)}
    ></span>`;
  }

  onKeyDown(event: KeyboardEvent): boolean {
    const at = this.context?.focus.focused.get();
    const by = { ArrowLeft: -10, ArrowRight: 10 }[event.key];
    if (!event.altKey || by === undefined || at?.section !== 'header') return false;
    const heading = event.composedPath()[0] as HTMLElement;
    this.resize(at.colId, heading.getBoundingClientRect().width + by);
    return true;
  }

  getState(): Widths {
    return this.widths;
  }

  setState(widths: Widths): void {
    this.configure(widths);
  }

  private drag(event: PointerEvent, colId: string): void {
    const handle = event.currentTarget as HTMLElement;
    const heading = (handle.getRootNode() as ShadowRoot).host;
    const start = heading.getBoundingClientRect().width - event.clientX;
    const stop = new AbortController();
    const { signal } = stop;
    event.preventDefault();
    addEventListener('pointermove', (at) => this.resize(colId, start + at.clientX), { signal });
    addEventListener('pointerup', () => stop.abort(), { signal });
    addEventListener('pointercancel', () => stop.abort(), { signal });
  }

  private resize(colId: string, width: number): void {
    this.widths = { ...this.widths, [colId]: Math.max(40, width) };
    this.context?.requestRender();
  }
}

/** Keeps columns at the left of the `stack` layout as it scrolls sideways. */
class PinnedColumnsModule implements GridModule<Soda> {
  readonly id = 'pinnedColumns';
  private pinned: readonly string[] = [];
  private context?: ModuleContext<Soda>;

  readonly styles = css`
    :host(.pinned) {
      position: sticky;
      left: var(--pinned-left);
      z-index: 2;
    }

    :host([role='gridcell'].pinned) {
      background: inherit;
    }

    :host(:not(.pinned)) {
      scroll-margin-left: var(--pinned-left);
    }
  `;

  init(context: ModuleContext<Soda>): void {
    this.context = context;
  }

  configure(pinned: readonly string[] | undefined): void {
    this.pinned = pinned ?? [];
    this.context?.requestRender();
  }

  transformColumns(columns: readonly ResolvedColumn<Soda>[]): readonly ResolvedColumn<Soda>[] {
    const isPinned = (column: ResolvedColumn<Soda>) => this.pinned.includes(column.colId);
    return [
      ...columns.filter(isPinned).map((column) => ({ ...column, sizing: 'fixed' as const })),
      ...columns.filter((column) => !isPinned(column)),
    ];
  }

  headerDecorator({ column }: HeaderSlotContext<Soda>): HeaderDecoration | null {
    return this.place(column);
  }

  cellDecorator({ column }: CellContext<Soda>): CellDecoration | null {
    return this.place(column);
  }

  /** How far from the left the pinned columns before this one reach. */
  private place(column: ResolvedColumn<Soda>) {
    const left = this.context!.getColumns()
      .slice(0, Math.min(column.index, this.pinned.length))
      .reduce((total, { width }) => total + width, 0);
    return {
      classes: this.pinned.includes(column.colId) ? ['pinned'] : [],
      customProperties: { '--pinned-left': `${left}px` },
    };
  }
}

const FIELDS = ['name', 'bid', 'ask', 'size', 'maker', 'flavour', 'can', 'fizz'];

const rows: Soda[] = Array.from({ length: 200 }, (_, i) => ({
  id: `r${i}`,
  ...Object.fromEntries(FIELDS.map((field) => [field, `${field} ${i}`])),
}));

let grid: Grid<Soda> | undefined;

afterEach(() => {
  grid?.remove();
  grid = undefined;
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 80));

async function mount(options: Partial<GridOptions<Soda>>): Promise<Grid<Soda>> {
  grid = document.createElement('ls-grid') as unknown as Grid<Soda>;
  grid.style.cssText = 'display:block;width:400px;height:300px';
  grid.gridOptions = {
    columns: FIELDS.map((field) => ({ field, width: 100 })),
    layout: 'stack',
    ...options,
  };
  grid.rowData = rows;
  document.body.append(grid);
  await settle();
  return grid;
}

function findAll(selector: string, root: ParentNode = grid!.shadowRoot!): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? findAll(selector, element.shadowRoot) : []),
  ]);
}

const headings = () => findAll('ls-grid-header-cell');
const firstRow = () => findAll('ls-grid-cell', findAll('ls-grid-row')[0]!.shadowRoot!);
const widths = (cells: HTMLElement[]) => cells.map((cell) => cell.getBoundingClientRect().width);
/** How far each is from the left of the grid. */
const lefts = (cells: HTMLElement[]) =>
  cells.map((cell) =>
    Math.round(cell.getBoundingClientRect().left - grid!.getBoundingClientRect().left),
  );
const scroller = () => grid!.shadowRoot!.querySelector<HTMLElement>('.scroller')!;

const press = (on: Element, key: string, init: KeyboardEventInit = {}) =>
  on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, ...init }));

const point = (on: EventTarget, type: string, clientX: number) =>
  on.dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, composed: true }));

it.each(['stack', 'flow'] as const)('resizes a column by dragging in %s', async (layout) => {
  await mount({ layout, modules: [new ColumnWidthsModule()] });
  const handle = findAll('.resize-handle')[1]!;

  point(handle, 'pointerdown', 200);
  point(window, 'pointermove', 220);
  await settle();
  // The same handle, as replacing it would end a drag on a touch screen.
  expect(findAll('.resize-handle')[1]).toBe(handle);
  point(window, 'pointermove', 250);
  point(window, 'pointerup', 250);
  point(window, 'pointermove', 400);
  await settle();

  expect(widths(headings()).slice(0, 3)).toEqual([100, 150, 100]);
  expect(widths(firstRow()).slice(0, 3)).toEqual([100, 150, 100]);
  expect(grid!.api.getLayout().instances[0]!.width).toBe(850);
});

it('resizes a column that fills the space from the width it has', async () => {
  await mount({
    columns: [{ field: 'name' }, { field: 'bid' }],
    modules: [new ColumnWidthsModule()],
  });
  const before = widths(headings())[0]!;

  headings()[0]!.focus();
  press(headings()[0]!, 'ArrowRight', { altKey: true });
  await settle();

  expect(widths(headings())[0]).toBeCloseTo(before + 10, 0);
  expect(headings()[0]!.matches(':focus')).toBe(true);
});

it('saves the widths, and takes them from the options', async () => {
  const mounted = await mount({ modules: [new ColumnWidthsModule()], columnWidths: { bid: 60 } });
  expect(widths(firstRow()).slice(0, 3)).toEqual([100, 60, 100]);

  headings()[1]!.focus();
  press(headings()[1]!, 'ArrowRight', { altKey: true });
  await settle();
  const saved = mounted.api.getState();
  expect(saved.columnWidths).toEqual({ bid: 70 });

  mounted.api.setOption('columnWidths', undefined);
  await settle();
  expect(widths(firstRow())[1]).toBe(100);

  mounted.api.setState(saved);
  await settle();
  expect(widths(firstRow())[1]).toBe(70);
});

it('pins columns, with their headings, as the rest scroll', async () => {
  await mount({ modules: [new PinnedColumnsModule()], pinnedColumns: ['name', 'size'] });

  scroller().scrollLeft = 150;
  await settle();

  expect(lefts(firstRow()).slice(0, 5)).toEqual([0, 100, 50, 150, 250]);
  expect(lefts(headings()).slice(0, 5)).toEqual([0, 100, 50, 150, 250]);
});

it('follows a pinned column that is resized', async () => {
  const mounted = await mount({
    modules: [new ColumnWidthsModule(), new PinnedColumnsModule()],
    pinnedColumns: ['name', 'bid'],
  });
  mounted.api.setOption('columnWidths', { name: 130 });
  await settle();
  scroller().scrollLeft = 200;
  await settle();

  expect(lefts(firstRow()).slice(0, 2)).toEqual([0, 130]);
  expect(lefts(headings()).slice(0, 2)).toEqual([0, 130]);
});

it('brings a focused cell out from under the pinned ones', async () => {
  await mount({ modules: [new PinnedColumnsModule()], pinnedColumns: ['name'] });
  scroller().scrollLeft = 250;
  await settle();
  firstRow()[4]!.focus();
  await settle();

  for (const _ of [1, 2]) {
    press(document.activeElement!, 'ArrowLeft');
    await settle();
  }

  expect(firstRow()[2]!.matches(':focus')).toBe(true);
  expect(lefts(firstRow())[2]).toBeGreaterThanOrEqual(100);
});

it('paints a pinned cell as its row is painted', async () => {
  const mounted = await mount({
    modules: [new PinnedColumnsModule(), new SelectionModule<Soda>()],
    pinnedColumns: ['name'],
    selection: { checkboxColumn: false },
  });
  mounted.style.setProperty('--grid-instance-background', 'rgb(1, 1, 1)');
  mounted.style.setProperty('--grid-row-background-hover', 'rgb(2, 2, 2)');
  mounted.style.setProperty('--grid-row-background-selected', 'rgb(3, 3, 3)');
  const colour = (index: number) => getComputedStyle(firstRow()[index]!).backgroundColor;
  const ofRow = () => getComputedStyle(findAll('ls-grid-row')[0]!).backgroundColor;
  await userEvent.hover(headings()[0]!);
  expect([colour(0), ofRow()]).toEqual(['rgb(1, 1, 1)', 'rgb(1, 1, 1)']);

  await userEvent.hover(firstRow()[1]!);
  expect([colour(0), ofRow()]).toEqual(['rgb(2, 2, 2)', 'rgb(2, 2, 2)']);

  mounted.api.selection.toggle('r0');
  await settle();
  expect([colour(0), ofRow()]).toEqual(['rgb(3, 3, 3)', 'rgb(3, 3, 3)']);
});
