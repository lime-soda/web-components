import { afterEach, expect, it } from 'vite-plus/test';
import '@lime-soda/grid/layouts';
import type { Grid, GridOptions } from '@lime-soda/grid';

interface Soda {
  id: string;
  [field: string]: unknown;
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
/** How far each is from the left of the grid. */
const lefts = (cells: HTMLElement[]) =>
  cells.map((cell) =>
    Math.round(cell.getBoundingClientRect().left - grid!.getBoundingClientRect().left),
  );
const scroller = () => grid!.shadowRoot!.querySelector<HTMLElement>('.scroller')!;

const press = (on: Element, key: string, init: KeyboardEventInit = {}) =>
  on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, ...init }));

it.each(['stack', 'flow'] as const)(
  'shows the whole of a cell that the keyboard goes to in %s',
  async (layout) => {
    await mount({ layout });
    scroller().scrollLeft = 250;
    await settle();
    firstRow()[4]!.focus();
    await settle();

    for (const _ of [1, 2]) {
      press(document.activeElement!, 'ArrowLeft');
      await settle();
    }

    expect(firstRow()[2]!.matches(':focus')).toBe(true);
    expect(lefts(firstRow())[2]).toBeGreaterThanOrEqual(0);
  },
);

it('leaves the scrolling alone when a cell is clicked', async () => {
  await mount({});
  scroller().scrollLeft = 250;
  await settle();

  firstRow()[2]!.focus({ preventScroll: true });
  await settle();

  expect(scroller().scrollLeft).toBe(250);
});

it('scrolls the rows with a heading that the keyboard goes to', async () => {
  await mount({});
  headings()[0]!.focus();
  for (const _ of FIELDS.slice(1)) {
    press(document.activeElement!, 'ArrowRight');
    await settle();
  }

  expect(headings().at(-1)!.matches(':focus')).toBe(true);
  expect(scroller().scrollLeft).toBeGreaterThan(0);
  expect(lefts(firstRow())).toEqual(lefts(headings()));
});

it('keeps the headings over their columns after a change of layout', async () => {
  const mounted = await mount({});
  scroller().scrollLeft = 150;
  await settle();
  expect(lefts(headings())).toEqual(lefts(firstRow()));

  mounted.gridOptions = { ...mounted.gridOptions!, layout: 'flow' };
  await settle();
  mounted.gridOptions = { ...mounted.gridOptions!, layout: 'stack' };
  await settle();
  expect(lefts(headings())).toEqual(lefts(firstRow()));
});

it('stays where it was scrolled to when put back in the page', async () => {
  const mounted = await mount({});
  scroller().scrollLeft = 150;
  await settle();

  mounted.remove();
  await settle();
  document.body.append(mounted);
  await settle();

  expect(scroller().scrollLeft).toBe(150);
  expect(lefts(headings())).toEqual(lefts(firstRow()));
});
