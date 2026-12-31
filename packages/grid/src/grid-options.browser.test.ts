import { afterEach, describe, expect, it } from 'vite-plus/test';
import type { Grid } from './components/grid.js';
import type { GridOptions } from './controller/grid-controller.js';
import './layouts.js';
import { SelectionModule } from './modules/selection/index.js';
import { SortModule } from './modules/sort/index.js';
import { TreeModule } from './modules/tree/index.js';

interface Row {
  id: string;
  name: string;
  price: number;
  group?: string;
}

const rows = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, price: i }));

let grid: Grid<Row>;
afterEach(() => grid.remove());

const frames = async (count = 6) => {
  for (let i = 0; i < count; i += 1) await new Promise((done) => requestAnimationFrame(done));
};

const mount = async (options: Partial<GridOptions<Row>> = {}, data = rows(40), label?: string) => {
  grid = document.createElement('ls-grid') as Grid<Row>;
  grid.style.cssText = 'display:block;width:700px;height:264px';
  if (label !== undefined) grid.setAttribute('aria-label', label);
  grid.gridOptions = {
    columns: [
      { field: 'name', width: 120 },
      { field: 'price', width: 80 },
    ],
    rowHeight: 24,
    headerHeight: 24,
    ...options,
  };
  grid.rowData = data;
  document.body.append(grid);
  await frames();
  return grid;
};

const set = async (options: Partial<GridOptions<Row>>) => {
  grid.gridOptions = { ...grid.gridOptions!, ...options };
  await frames();
};

const all = (root: ParentNode, selector: string): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? all(element.shadowRoot, selector) : []),
  ]);
const find = (selector: string) => all(grid.shadowRoot!, selector);

describe('the name of the grid', () => {
  it('is one put on the element, unless the options have one', async () => {
    await mount({}, rows(1), 'Limes');
    expect(grid.getAttribute('aria-label')).toBe('Limes');

    await set({ ariaLabel: 'Colas' });
    expect(grid.getAttribute('aria-label')).toBe('Colas');
  });

  it('is its own when it has none, and can be replaced later', async () => {
    await mount({}, rows(1));
    expect(grid.getAttribute('aria-label')).toBe('Data grid');

    grid.setAttribute('aria-label', 'Limes');
    await set({ rowHeight: 30 });
    expect(grid.getAttribute('aria-label')).toBe('Limes');
  });
});

it('takes what sorting put on a heading off again', async () => {
  const sorted = { modules: [new SortModule<Row>()], defaultColDef: { sortable: true } };
  await mount({ ...sorted, columns: [{ field: 'name', width: 120 }] }, rows(1));
  const [heading] = find('ls-grid-header-cell');
  expect(heading!.getAttribute('aria-sort')).toBe('none');

  await set({ columns: [{ field: 'name', width: 120, sortable: false }] });
  expect(heading!.hasAttribute('aria-sort')).toBe(false);
  expect(heading!.classList.contains('ls-grid-sortable')).toBe(false);

  // Its arrow is drawn, so a screen reader is told as well.
  grid.api.sort.setModel([{ colId: 'name', direction: 'asc' }]);
  await frames();
  expect(heading!.getAttribute('aria-sort')).toBe('ascending');
});

it('closes up when the checkbox column is hidden', async () => {
  await mount({ modules: [new SelectionModule<Row>()] });
  const width = () => find('ls-grid-instance')[0]!.getBoundingClientRect().width;
  const before = width();

  grid.api.setOption('selection', { checkboxColumn: false });
  await frames();

  expect(before - width()).toBe(28);
  expect(find('ls-grid-instance')[0]!.scrollWidth).toBeLessThanOrEqual(Math.ceil(width()));
});

describe('rows left out by maxInstances', () => {
  const notice = () => find('.not-shown')[0]?.textContent?.trim();

  it('are counted after the last block', async () => {
    await mount({ maxInstances: 2 }, rows(40));
    const shown = find('ls-grid-row').length;

    expect(shown).toBeLessThan(40);
    expect(notice()).toBe(`${40 - shown} more rows not shown`);
  });

  it('are counted without the headings that are repeated', async () => {
    const data = [
      { id: 'g', name: 'Group', price: 0 },
      ...rows(40).map((row) => ({ ...row, group: 'g' })),
    ];
    await mount(
      {
        maxInstances: 2,
        modules: [new TreeModule<Row>()],
        tree: { getParentId: (row) => row.group, defaultExpanded: true },
      },
      data,
    );
    const shown = find('ls-grid-row[aria-rowindex]').length;

    expect(notice()).toBe(`${41 - shown} more rows not shown`);
  });

  it('are not mentioned when there are none', async () => {
    await mount({ maxInstances: 2 }, rows(5));
    expect(notice()).toBeUndefined();
  });
});

it('uses the words it is given', async () => {
  const data = [
    { id: 'g', name: 'Group', price: 0 },
    ...rows(40).map((row) => ({ ...row, group: 'g' })),
  ];
  await mount(
    {
      maxInstances: 1,
      modules: [new TreeModule<Row>(), new SelectionModule<Row>()],
      labels: {
        noRows: 'Aucune ligne',
        rows: (first, last) => `Lignes ${first} à ${last}`,
        notShown: (count) => `${count} lignes masquées`,
      },
      tree: {
        getParentId: (row) => row.group,
        defaultExpanded: true,
        labels: { expand: 'Ouvrir', collapse: 'Fermer' },
      },
      selection: { labels: { select: 'Choisir', column: 'Choix' } },
    },
    data,
  );

  expect(find('ls-grid-instance')[0]!.getAttribute('aria-label')).toMatch(/^Lignes 1 à \d+$/);
  expect(find('.not-shown')[0]!.textContent).toContain('lignes masquées');
  expect(find('.ls-grid-expander')[0]!.getAttribute('aria-label')).toBe('Fermer');
  expect(find('.ls-grid-visually-hidden')[0]!.textContent).toBe('Choix');
  expect(find('ls-grid-row ls-checkbox, ls-checkbox')[0]!.getAttribute('aria-label')).toBe(
    'Choisir',
  );

  // Those not given stay in English.
  grid.api.selection.setSelected('r0', true);
  await frames();
  expect(find('ls-checkbox[aria-label="Deselect"]')).not.toHaveLength(0);

  grid.api.setRowData([]);
  await frames();
  expect(find('.empty')[0]!.textContent).toContain('Aucune ligne');
});
