import { html } from 'lit';
import { afterEach, expect, it } from 'vite-plus/test';
import '@lime-soda/grid/layouts';
import type {
  Grid,
  GridModule,
  HeaderSlotContext,
  ModuleContext,
  ResolvedColumn,
} from '@lime-soda/grid';
import { FilterModule } from '@lime-soda/grid/filter';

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
}

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnOrder?: readonly string[];
  }
  interface GridApi<TData> {
    setColumnOrder(order: readonly string[]): void;
  }
}

/** Puts columns in an order the application keeps. */
class ColumnOrderModule implements GridModule<Quote> {
  readonly id = 'column-order';
  readonly optionKey = 'columnOrder';
  private order: readonly string[] = [];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>): void {
    this.context = context;
  }

  configure(order: readonly string[] | undefined): void {
    this.order = order ?? [];
    this.context?.invalidate();
  }

  apiExtension() {
    return { setColumnOrder: (order: readonly string[]) => this.configure(order) };
  }

  transformColumns(columns: readonly ResolvedColumn<Quote>[]) {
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
        this.context
          ?.getModule<FilterModule<Quote>>('filter')
          ?.setFilter((row) => row.name.includes(text));
      }}
    />`;
  }
}

let grid: Grid<Quote> | undefined;

afterEach(() => {
  grid?.remove();
  grid = undefined;
});

async function mount(modules: GridModule<Quote>[], columnOrder?: string[]): Promise<Grid<Quote>> {
  grid = document.createElement('ls-grid') as unknown as Grid<Quote>;
  grid.style.cssText = 'display:block;width:600px;height:300px';
  grid.gridOptions = {
    columns: [
      { field: 'name', width: 200 },
      { field: 'price', width: 100 },
    ],
    layout: 'stack',
    modules,
    ...(columnOrder ? { columnOrder } : {}),
  };
  grid.rowData = [
    { id: 'a', name: 'UKT', price: 100 },
    { id: 'b', name: 'DBR', price: 99 },
  ];
  document.body.append(grid);
  await grid.updateComplete;
  return grid;
}

const colIds = (from: Grid<Quote>) => from.api.getColumns().map((column) => column.colId);

it('adds a feature with its own config key and api method', async () => {
  const mounted = await mount([new ColumnOrderModule()], ['price', 'name']);
  expect(colIds(mounted)).toEqual(['price', 'name']);

  mounted.api.setColumnOrder(['name', 'price']);
  expect(colIds(mounted)).toEqual(['name', 'price']);
});

it('adds a control to a heading that drives a built-in module', async () => {
  const mounted = await mount([new FilterModule<Quote>(), new FilterBoxModule()]);
  const instance = mounted.shadowRoot!.querySelector('ls-grid-instance')!;
  await instance.updateComplete;
  const heading = instance.shadowRoot!.querySelector('ls-grid-header-cell')!;
  await heading.updateComplete;
  const box = heading.shadowRoot!.querySelector<HTMLInputElement>('[aria-label="Filter names"]')!;

  box.value = 'DBR';
  box.dispatchEvent(new Event('input', { bubbles: true }));

  const shown = mounted.api.getLayout().instances.flatMap((i) => i.rows.map((row) => row.rowId));
  expect(shown).toEqual(['b']);
});
