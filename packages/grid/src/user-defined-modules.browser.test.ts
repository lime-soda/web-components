import { html } from 'lit';
import { afterEach, expect, it } from 'vite-plus/test';
import '@lime-soda/grid/layouts';
import { CellRendererElement, defineElement } from '@lime-soda/grid';
import type {
  CellContext,
  CellDecoration,
  Grid,
  GridModule,
  GridOptions,
  HeaderSlotContext,
  ModuleContext,
  ResolvedColumn,
  RowContextInfo,
  RowDecoration,
} from '@lime-soda/grid';
import { ClipboardModule } from '@lime-soda/grid/clipboard';
import { EditModule } from '@lime-soda/grid/edit';
import { FilterModule } from '@lime-soda/grid/filter';
import { SelectionModule, type SelectionApi } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { TreeModule } from '@lime-soda/grid/tree';

/**
 * Modules written as an application would write them.
 *
 * Imports come from the package's public entry points alone. If one of these
 * needs a path into the source, so would everyone else's.
 */

interface Quote {
  id: string;
  name: string;
  price: number;
  parent?: string;
}

interface ColumnOrderApi {
  reset(): void;
}

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnOrder?: readonly string[];
  }
  interface GridApi<TData> {
    readonly columnOrder: ColumnOrderApi;
  }
}

/** Puts columns in an order the application keeps. */
class ColumnOrderModule implements GridModule<Quote> {
  readonly id = 'columnOrder';
  private order: readonly string[] = [];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
  }

  configure(order: readonly string[] | undefined): void {
    this.order = order ?? [];
    this.context?.invalidate();
  }

  provideApi(): ColumnOrderApi {
    return { reset: () => this.context?.api.setOption('columnOrder', undefined) };
  }

  transformColumns(columns: readonly ResolvedColumn<Quote>[]) {
    if (this.order.length === 0) return columns;
    const place = (column: ResolvedColumn<Quote>) => this.order.indexOf(column.colId);
    return [...columns].sort((a, b) => place(a) - place(b));
  }
}

/** A box in the heading of the name column, which drives the grid's filter. */
class FilterBoxModule implements GridModule<Quote> {
  readonly id = 'filter-box';
  readonly dependsOn = ['filter'];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
  }

  headerSlot({ column }: HeaderSlotContext<Quote>) {
    if (column.colId !== 'name') return null;
    return html`<input
      aria-label="Filter names"
      @input=${(event: Event) => {
        const text = (event.target as HTMLInputElement).value;
        this.context?.api.setOption('filter', (row) => row.name.includes(text));
      }}
    />`;
  }
}

/** An expander of the application's own, in place of the tree's. */
class OwnExpanderModule implements GridModule<Quote> {
  readonly id = 'own-expander';
  readonly dependsOn = ['tree'];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
  }

  cellDecorator({ row, column }: CellContext<Quote>): CellDecoration | null {
    if (column.colId !== 'name' || !row.meta?.['hasChildren']) return null;
    return {
      prefix: html`<button
        class="own-expander"
        @click=${() => this.context?.api.tree.toggle(row.rowId)}
      >
        ${row.meta['isExpanded'] ? 'close' : 'open'}
      </button>`,
    };
  }
}

/** A column that selects with a button, in place of the built-in checkboxes. */
class OwnSelectionColumnModule implements GridModule<Quote> {
  readonly id = 'own-selection-column';
  readonly dependsOn = ['selection'];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
  }

  private get selection(): SelectionApi {
    return this.context!.api.selection;
  }

  provideColumns() {
    return [{ colId: 'pick', headerName: 'Pick', width: 60 }];
  }

  cellContent({ row, column }: CellContext<Quote>) {
    if (column.colId !== 'pick') return null;
    return html`<button class="pick" @click=${() => this.selection.toggle(row.rowId)}>
      ${this.selection.getRowState(row.rowId)}
    </button>`;
  }
}

/** Selection the application keeps itself, which the built-in clipboard copies. */
class OwnSelectionModule implements GridModule<Quote> {
  readonly id = 'own-selection';

  provideSelectedRowIds(): readonly string[] {
    return ['b'];
  }
}

/** A key that goes to the next row priced under 100, and a list of the rows that changed. */
class NextStaleModule implements GridModule<Quote> {
  readonly id = 'next-stale';
  readonly changes: string[] = [];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
    context.addTeardown(context.store.subscribe(({ updated }) => this.changes.push(...updated)));
  }

  onKeyDown(event: KeyboardEvent): boolean {
    const { context } = this;
    const at = context?.focus.focused.get();
    if (event.key !== 'n' || !context || !at) return false;
    const rows = context.rows.get();
    const from = rows.findIndex((row) => row.id === at.rowKey);
    const to = rows.findIndex(
      (row, index) => index > from && (context.store.getRow(row.rowId)?.price ?? 0) < 100,
    );
    return to !== -1 && context.focus.moveRow(to - from);
  }
}

/** Counts presses, which the renderer below shows. */
class CounterModule implements GridModule<Quote> {
  readonly id = 'counter';
  count = 0;
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
    defineElement('test-counter-cell', CounterCell);
  }

  add(): void {
    this.count += 1;
    this.context?.requestRender();
  }
}

class CounterCell extends CellRendererElement<Quote, number> {
  override render() {
    const count = this.getModule<CounterModule>('counter')?.count;
    return html`${this.row?.rowId} ${this.api?.getRowCount()} ${count}`;
  }
}

/** A menu on a right-click, which changes the row it was opened on. */
class RowMenuModule implements GridModule<Quote> {
  readonly id = 'row-menu';
  readonly opened: string[] = [];

  init(context: ModuleContext<Quote>): void {
    context.listen('contextmenu', (event) => {
      const cell = context.api.getCellFromEvent(event);
      if (!cell) return;
      event.preventDefault();
      this.opened.push(`${cell.node?.data.name} ${cell.column.colId} ${String(cell.value)}`);
    });
  }
}

/** Follows the price of each row for as long as it is in view. */
class PriceFeedModule implements GridModule<Quote> {
  readonly id = 'price-feed';
  readonly followed = new Set<string>();
  calls = 0;

  init(context: ModuleContext<Quote>): void {
    context.listen('ls-grid-rows-in-view-changed', ({ detail }) => {
      this.calls += 1;
      for (const id of detail.entered) this.followed.add(id);
      for (const id of detail.left) this.followed.delete(id);
    });
  }
}

/** A last row with the total of the prices shown. */
class TotalModule implements GridModule<Quote> {
  readonly id = 'total';

  init(context: ModuleContext<Quote>): void {
    context.addStage({
      id: 'total',
      phase: 'decorate',
      dependsOn: new Set(['price']),
      run: (rows, { store }) => {
        const price = rows.reduce((sum, row) => sum + (store.getRow(row.rowId)?.price ?? 0), 0);
        const data: Quote = { id: 'total', name: 'Total', price };
        return [...rows, { id: 'total', rowId: 'total', data, meta: { isTotal: true } }];
      },
    });
  }

  rowDecorator({ row }: RowContextInfo<Quote>): RowDecoration | null {
    return row.meta?.['isTotal'] ? { attributes: { 'data-total': '' } } : null;
  }
}

let grid: Grid<Quote> | undefined;

afterEach(() => {
  grid?.remove();
  grid = undefined;
});

async function mount(
  modules: GridModule<Quote>[],
  options: Partial<GridOptions<Quote>> = {},
  data: Quote[] = [
    { id: 'a', name: 'Lime', price: 100 },
    { id: 'b', name: 'Cola', price: 99 },
  ],
): Promise<Grid<Quote>> {
  grid = document.createElement('ls-grid') as unknown as Grid<Quote>;
  grid.style.cssText = 'display:block;width:600px;height:300px';
  grid.gridOptions = {
    columns: [
      { field: 'name', width: 200 },
      { field: 'price', width: 100 },
    ],
    layout: 'stack',
    modules,
    ...options,
  };
  grid.rowData = data;
  document.body.append(grid);
  await grid.updateComplete;
  return grid;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 60));

/** Everything in the grid that matches, shadow roots included. */
function findAll(selector: string, root: ParentNode = grid!.shadowRoot!): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? findAll(selector, element.shadowRoot) : []),
  ]);
}

const colIds = (from: Grid<Quote>) => from.api.getColumns().map((column) => column.colId);

it('adds a feature with its own config key and api method', async () => {
  const mounted = await mount([new ColumnOrderModule()], { columnOrder: ['price', 'name'] });
  expect(colIds(mounted)).toEqual(['price', 'name']);

  await settle();
  const inOrder = findAll('ls-grid-row')[0]!.shadowRoot!.querySelectorAll('ls-grid-cell');
  expect([...inOrder].map((cell) => cell.getAttribute('aria-colindex'))).toEqual(['1', '2']);

  mounted.api.setOption('columnOrder', ['name', 'price']);
  expect(colIds(mounted)).toEqual(['name', 'price']);

  mounted.api.setOption('columnOrder', ['price', 'name']);
  mounted.api.columnOrder.reset();
  expect(colIds(mounted)).toEqual(['name', 'price']);
});

it('adds a control to a heading that drives a built-in module', async () => {
  const mounted = await mount([new FilterModule<Quote>(), new FilterBoxModule()]);
  const instance = mounted.shadowRoot!.querySelector('ls-grid-instance')!;
  await instance.updateComplete;
  const heading = instance.shadowRoot!.querySelector('ls-grid-header-cell')!;
  await heading.updateComplete;
  const box = heading.shadowRoot!.querySelector<HTMLInputElement>('[aria-label="Filter names"]')!;

  box.value = 'Cola';
  box.dispatchEvent(new Event('input', { bubbles: true }));

  const shown = mounted.api.getLayout().instances.flatMap((i) => i.rows.map((row) => row.rowId));
  expect(shown).toEqual(['b']);
});

it("draws its own expander in place of the tree module's", async () => {
  const mounted = await mount(
    [new TreeModule<Quote>(), new OwnExpanderModule()],
    { tree: { getParentId: (row) => row.parent ?? null, treeColumn: null } },
    [
      { id: 'a', name: 'Limes', price: 0 },
      { id: 'b', name: 'Lime', price: 100, parent: 'a' },
    ],
  );
  await settle();
  expect(findAll('.ls-grid-expander, .ls-grid-tree-indent, .ls-grid-tree-spacer')).toEqual([]);

  findAll('.own-expander')[0]!.click();
  await settle();

  expect(mounted.api.tree.isExpanded('a')).toBe(true);
  expect(findAll('.own-expander')[0]!.textContent.trim()).toBe('close');
});

it('draws its own selection column in place of the checkboxes', async () => {
  const mounted = await mount([new SelectionModule<Quote>(), new OwnSelectionColumnModule()], {
    selection: { checkboxColumn: false },
  });
  await settle();
  expect(findAll('ls-checkbox')).toEqual([]);

  findAll('.pick')[1]!.click();
  await settle();

  expect(mounted.api.selection.getRowIds()).toEqual(['b']);
  expect(findAll('.pick').map((button) => button.textContent.trim())).toEqual([
    'unchecked',
    'checked',
  ]);
});

it('feeds a built-in module, which does not know it by name', async () => {
  const mounted = await mount([new ClipboardModule<Quote>(), new OwnSelectionModule()]);

  expect(mounted.api.clipboard.toCsv({ includeHeaders: false })).toBe('Cola,99');
});

it('reads the rows, follows their changes and moves focus', async () => {
  const module = new NextStaleModule();
  const mounted = await mount([module], {}, [
    { id: 'a', name: 'Lime', price: 100 },
    { id: 'b', name: 'Berry', price: 101 },
    { id: 'c', name: 'Cola', price: 99 },
  ]);
  await settle();
  const names = findAll('ls-grid-cell').filter((cell) => cell.matches(':nth-child(1)'));
  names[0]!.focus();

  names[0]!.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'n', bubbles: true, composed: true }),
  );
  await settle();
  expect(names[2]!.matches(':focus')).toBe(true);

  mounted.api.applyTransaction({ update: [{ id: 'b', name: 'Berry', price: 98 }] });
  await settle();
  expect(module.changes).toEqual(['b']);
});

it('draws a cell from a module, and again when the module changes', async () => {
  const module = new CounterModule();
  await mount([module], {
    columns: [{ field: 'price', cellRenderer: 'test-counter-cell' }],
  });
  await settle();
  const text = () =>
    findAll('test-counter-cell').map((cell) => cell.shadowRoot!.textContent.trim());
  expect(text()).toEqual(['a 2 0', 'b 2 0']);

  module.add();
  await settle();
  expect(text()).toEqual(['a 2 1', 'b 2 1']);
});

const rightClick = (on: HTMLElement) => {
  const event = new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true });
  on.dispatchEvent(event);
  return event;
};

it('opens a menu on the cell that was right-clicked, and not on a heading', async () => {
  const module = new RowMenuModule();
  await mount([module]);
  await settle();

  const onCell = rightClick(findAll('.content')[3]!);
  const onHeading = rightClick(findAll('ls-grid-header-cell')[0]!);

  expect(module.opened).toEqual(['Cola price 99']);
  expect([onCell.defaultPrevented, onHeading.defaultPrevented]).toEqual([true, false]);
});

it('stops listening while the grid is out of the page', async () => {
  const module = new RowMenuModule();
  const mounted = await mount([module]);
  await settle();
  mounted.remove();
  await settle();
  rightClick(findAll('ls-grid-cell')[0]!);
  expect(module.opened).toEqual([]);

  document.body.append(mounted);
  await settle();
  rightClick(findAll('ls-grid-cell')[0]!);
  expect(module.opened).toEqual(['Lime name Lime']);
});

it('tells an application which cell and column an event is from', async () => {
  const mounted = await mount([]);
  await settle();
  const seen: unknown[] = [];
  let late: Event | undefined;
  mounted.addEventListener('click', (event) => {
    late = event;
    const cell = mounted.api.getCellFromEvent(event);
    seen.push([cell?.row.rowId, mounted.api.getColumnFromEvent(event)?.colId, cell?.element]);
  });
  const cell = findAll('ls-grid-cell')[1]!;

  cell.click();
  findAll('ls-grid-header-cell')[0]!.click();
  mounted.click();

  expect(seen).toEqual([
    ['a', 'price', cell],
    [undefined, 'name', undefined],
    [undefined, undefined, undefined],
  ]);
  expect(mounted.api.getCellFromEvent(late!)).toBeUndefined();
});

it('leaves the cells of a grid inside a cell to that grid', async () => {
  const inner = document.createElement('ls-grid') as unknown as Grid<Quote>;
  inner.style.cssText = 'display:block;width:200px;height:100px';
  inner.gridOptions = { columns: [{ field: 'name' }], layout: 'stack' };
  inner.rowData = [{ id: 'z', name: 'Inner', price: 1 }];
  const mounted = await mount(
    [],
    { columns: [{ field: 'name', cellRenderer: () => html`${inner}` }], rowHeight: 100 },
    [{ id: 'a', name: 'Lime', price: 100 }],
  );
  await settle();
  const seen: unknown[] = [];
  mounted.addEventListener('click', (event) => {
    seen.push(
      inner.api.getCellFromEvent(event)?.row.rowId,
      mounted.api.getCellFromEvent(event)?.row.rowId,
    );
  });

  findAll('ls-grid-cell', inner.shadowRoot!)[0]!.click();

  expect(seen).toEqual(['z', 'a']);
});

const many = Array.from({ length: 1000 }, (_, i) => ({ id: `r${i}`, name: `R${i}`, price: i }));

it.each(['stack', 'flow'] as const)('follows the rows in view in the %s layout', async (layout) => {
  const feed = new PriceFeedModule();
  const mounted = await mount([feed], { layout }, many);
  await settle();
  const first = [...feed.followed];
  expect(first).toContain('r0');
  expect(first).not.toContain('r900');
  expect(first.length).toBeLessThan(200);
  expect(feed.calls).toBe(1);

  mounted.api.scrollToRow('r900');
  await settle();
  expect(feed.followed).toContain('r900');
  expect(feed.followed).not.toContain('r0');
  expect([...feed.followed].sort()).toEqual([...mounted.api.getRowIdsInView()].sort());
});

it('lets go of a row that is removed, and hears nothing of a price', async () => {
  const feed = new PriceFeedModule();
  const mounted = await mount([feed]);
  await settle();

  mounted.api.applyTransaction({ update: [{ id: 'a', name: 'Lime', price: 5 }] });
  await settle();
  expect(feed.calls).toBe(1);

  mounted.api.applyTransaction({ remove: ['a'] });
  await settle();
  expect([...feed.followed]).toEqual(['b']);
});

it('follows no rows while the grid is hidden or out of the page', async () => {
  const feed = new PriceFeedModule();
  const mounted = await mount([feed]);
  await settle();
  expect(feed.followed.size).toBe(2);

  mounted.style.display = 'none';
  await settle();
  expect(feed.followed.size).toBe(0);

  mounted.style.display = 'block';
  await settle();
  expect(feed.followed.size).toBe(2);

  mounted.remove();
  await settle();
  expect(feed.followed.size).toBe(0);
  expect(mounted.api.getRowIdsInView()).toEqual([]);

  document.body.append(mounted);
  await settle();
  expect(feed.followed.size).toBe(2);
});

const textOfRows = () =>
  findAll('ls-grid-row').map((row) =>
    findAll('.content, .renderer', row.shadowRoot!)
      .map((cell) => cell.textContent.trim())
      .join(' '),
  );

it('adds a total that follows the prices and the filter, and redraws no other row', async () => {
  const drawn: string[] = [];
  const mounted = await mount([new TotalModule(), new FilterModule<Quote>()], {
    columns: [
      { field: 'name', cellRenderer: ({ value }) => (drawn.push(String(value)), value) },
      { field: 'price', valueFormatter: ({ value }) => `£${String(value)}` },
    ],
  });
  await settle();
  expect(textOfRows()).toEqual(['Lime £100', 'Cola £99', 'Total £199']);
  expect(findAll('[data-total]')).toHaveLength(1);

  drawn.length = 0;
  mounted.api.applyTransaction({ update: [{ id: 'a', name: 'Lime', price: 1 }] });
  await settle();
  expect(textOfRows()).toEqual(['Lime £1', 'Cola £99', 'Total £100']);
  expect([...new Set(drawn)].sort()).toEqual(['Lime', 'Total']);

  mounted.api.setOption('filter', (row) => row.name === 'Cola');
  await settle();
  expect(textOfRows()).toEqual(['Cola £99', 'Total £99']);
  expect(mounted.api.getRowIdsInView()).toEqual(['b']);
  expect(mounted.api.getRowCount()).toBe(2);
});

it.each([
  ['alone', []],
  ['with groups', [new TreeSelectionModule<Quote>()]],
])('does not select, edit or export a total, %s', async (_, extra) => {
  const tree = extra.length > 0;
  const mounted = await mount(
    [
      ...(tree ? [new TreeModule<Quote>()] : []),
      new TotalModule(),
      new SelectionModule<Quote>(),
      new ClipboardModule<Quote>(),
      new EditModule<Quote>(),
      ...extra,
    ],
    {
      selection: { clickToSelect: true },
      edit: { editable: true },
      ...(tree ? { tree: { getParentId: () => null } } : {}),
      ...(tree ? { treeSelection: { getParentId: () => null } } : {}),
    },
  );
  await settle();
  const total = findAll('ls-grid-row')[2]!;
  expect(findAll('ls-checkbox', total.shadowRoot!)).toEqual([]);
  expect(total.hasAttribute('aria-selected')).toBe(false);
  expect(findAll('ls-checkbox')).toHaveLength(3); // the heading's and two rows'

  const cell = total.shadowRoot!.querySelectorAll<HTMLElement>('ls-grid-cell')[2]!;
  cell.click();
  cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
  expect(mounted.api.selection.getRowIds()).toEqual([]);
  expect(mounted.api.edit.getCell()).toBeNull();

  mounted.api.selection.selectAll();
  expect(mounted.api.selection.getRowIds()).toEqual(['a', 'b']);
  expect(mounted.api.clipboard.toCsv({ includeHeaders: false })).toBe('Lime,100\nCola,99');
});

it('repeats nothing of a total, and lets the keyboard reach it', async () => {
  const mounted = await mount([new TotalModule()], { layout: 'flow' }, many.slice(0, 30));
  await settle();
  const totals = () => findAll('[data-total]');
  expect(totals()).toHaveLength(1);

  const last = mounted.api.getLayout().instances.at(-1)!.rows.at(-2)!;
  findAll('ls-grid-row')
    .find((row) => (row as unknown as { row: { id: string } }).row.id === last.id)!
    .shadowRoot!.querySelector<HTMLElement>('ls-grid-cell')!
    .focus();
  document.activeElement!.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }),
  );
  await settle();
  expect(totals()[0]!.shadowRoot!.querySelector('ls-grid-cell')!.matches(':focus')).toBe(true);
});

it('draws every cell again on refresh, for what it reads from outside the rows', async () => {
  let rate = 1;
  const mounted = await mount([], {
    columns: [{ colId: 'converted', valueGetter: ({ data }) => data.price * rate }],
  });
  await settle();
  expect(textOfRows()).toEqual(['100', '99']);

  rate = 2;
  mounted.api.refresh();
  await settle();
  expect(textOfRows()).toEqual(['200', '198']);
});
