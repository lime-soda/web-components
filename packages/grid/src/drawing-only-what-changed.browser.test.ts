import { afterEach, expect, it } from 'vite-plus/test';
import '@lime-soda/grid/layouts';
import type { CellRendererFn, Grid } from '@lime-soda/grid';

interface Soda {
  id: string;
  name: string;
  price: number;
}

const rows: Soda[] = Array.from({ length: 500 }, (_, i) => ({
  id: `r${i}`,
  name: `Soda ${i}`,
  price: i,
}));

let grid: Grid<Soda> | undefined;
let drawn: string[] = [];

afterEach(() => {
  grid?.remove();
  grid = undefined;
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 80));

/** A grid that notes each cell it draws. */
async function mount(layout: 'stack' | 'flow'): Promise<Grid<Soda>> {
  const cellRenderer: CellRendererFn<Soda> = ({ node, column, value }) => {
    drawn.push(`${node.id} ${column.colId}`);
    return String(value);
  };
  grid = document.createElement('ls-grid') as unknown as Grid<Soda>;
  grid.style.cssText = 'display:block;width:600px;height:300px';
  grid.gridOptions = {
    columns: [
      { field: 'name', width: 100, cellRenderer },
      { field: 'price', width: 100, cellRenderer },
    ],
    layout,
    rowHeight: 24,
  };
  grid.rowData = rows;
  document.body.append(grid);
  await settle();
  drawn = [];
  return grid;
}

function findAll(selector: string, root: ParentNode = grid!.shadowRoot!): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? findAll(selector, element.shadowRoot) : []),
  ]);
}

const tabStops = () => findAll('ls-grid-cell').filter((cell) => cell.tabIndex === 0);

it('draws only the rows that come into view as the list scrolls', async () => {
  const mounted = await mount('stack');
  const before = mounted.api.getLayout().instances[0]!.rows.map((row) => row.rowId);

  mounted.shadowRoot!.querySelector('.scroller')!.scrollTop = 24 * 3;
  await settle();

  expect(drawn.length).toBeGreaterThan(0);
  expect(drawn.filter((cell) => before.includes(cell.split(' ')[0]!))).toEqual([
    // Where the tab stop was, and where it is.
    'r0 name',
    'r3 name',
  ]);
  expect(tabStops()).toHaveLength(1);
  expect(tabStops()[0]!.shadowRoot!.textContent).toContain('Soda 3');
});

it.each(['stack', 'flow'] as const)(
  'draws only the two cells that focus moves between in %s',
  async (layout) => {
    await mount(layout);
    const [first] = findAll('ls-grid-cell');
    first!.focus();
    await settle();
    drawn = [];

    first!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }),
    );
    await settle();

    expect([...new Set(drawn)].sort()).toEqual(['r0 name', 'r1 name']);
    expect(tabStops()).toHaveLength(1);
    expect(tabStops()[0]!.matches(':focus')).toBe(true);
  },
);
