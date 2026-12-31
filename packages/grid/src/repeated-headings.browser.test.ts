import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import type { Grid } from './components/grid.js';
import './layouts.js';
import { EditModule } from './modules/edit/index.js';
import { SelectionModule } from './modules/selection/index.js';
import { TreeModule } from './modules/tree/index.js';

/**
 * A heading drawn again where its group carries on answers the mouse as the
 * first does. Real clicks, because the browser is what refused them.
 */

interface Row {
  id: string;
  name: string;
  group?: string;
}

const data: Row[] = [
  { id: 'g', name: 'Group' },
  ...Array.from({ length: 30 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, group: 'g' })),
];

let grid: Grid<Row>;

const frames = async (count = 10) => {
  for (let i = 0; i < count; i += 1) await new Promise((done) => requestAnimationFrame(done));
};

const all = (root: ParentNode, selector: string): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>('*')].flatMap((element) => [
    ...(element.matches(selector) ? [element] : []),
    ...(element.shadowRoot ? all(element.shadowRoot, selector) : []),
  ]);

/** The headings drawn: the row itself, then its copies. */
const headings = () =>
  all(grid.shadowRoot!, 'ls-grid-row').filter((row) =>
    all(row.shadowRoot!, 'ls-grid-cell').some((cell) =>
      cell.shadowRoot?.textContent?.includes('Group'),
    ),
  );
const inCopy = (selector: string) => all(headings()[1]!.shadowRoot!, selector)[0]!;

const focusedRow = () => {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
    if (active.localName === 'ls-grid-row') return active;
  }
  return active;
};

beforeEach(async () => {
  grid = document.createElement('ls-grid') as Grid<Row>;
  grid.style.cssText = 'display:block;width:700px;height:264px';
  grid.gridOptions = {
    columns: [{ field: 'name', width: 160, editable: true }],
    rowHeight: 24,
    headerHeight: 24,
    modules: [new TreeModule<Row>(), new SelectionModule<Row>(), new EditModule<Row>()],
    tree: { getParentId: (row) => row.group, defaultExpanded: true },
    selection: { clickToSelect: true },
  };
  grid.rowData = data;
  document.body.append(grid);
  await frames();
  expect(headings().length).toBeGreaterThan(1);
});
afterEach(() => grid.remove());

describe('a repeated heading', () => {
  it('closes its group', async () => {
    await userEvent.click(inCopy('.ls-grid-expander'));
    await frames();

    expect(all(grid.shadowRoot!, 'ls-grid-row')).toHaveLength(1);
  });

  it('is selected by its checkbox, in every copy', async () => {
    await userEvent.click(inCopy('ls-checkbox'));
    await frames();

    expect(grid.api.selection.getRowIds()).toEqual(['g']);
    for (const row of headings()) expect(row.getAttribute('aria-selected')).toBe('true');
  });

  it('is selected by a click on the row', async () => {
    await userEvent.click(all(headings()[1]!.shadowRoot!, 'ls-grid-cell')[1]!);
    await frames();

    expect(grid.api.selection.getRowIds()).toEqual(['g']);
  });

  it('gives focus to the heading it repeats, and the keyboard carries on from there', async () => {
    await userEvent.click(all(headings()[1]!.shadowRoot!, 'ls-grid-cell')[1]!);
    await frames();
    expect(focusedRow()).toBe(headings()[0]);

    await userEvent.keyboard('{ArrowDown}');
    await frames();
    expect(focusedRow()?.getAttribute('aria-rowindex')).toBe('3');
  });

  it('has no editor of its own', async () => {
    // Kept, as the text it is found by goes while it is edited.
    const [heading] = headings();
    grid.api.edit.start('g', 'name');
    await frames();

    expect(all(grid.shadowRoot!, '[data-editing]')).toHaveLength(1);
    expect(focusedRow()).toBe(heading);
  });

  it('is out of the Tab order and of what screen readers are told', async () => {
    const report = await axe.run(grid, { rules: { 'color-contrast': { enabled: false } } });
    expect(report.violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

    await userEvent.click(all(headings()[0]!.shadowRoot!, 'ls-grid-cell')[1]!);
    const visited: (Element | null)[] = [];
    // Past every row, so past where the copies are.
    for (let i = 0; i < 70; i += 1) {
      await userEvent.keyboard('{Tab}');
      visited.push(focusedRow());
    }
    expect(visited).toContain(all(grid.shadowRoot!, 'ls-grid-row[aria-rowindex="20"]')[0]);
    for (const copy of headings().slice(1)) expect(visited).not.toContain(copy);
  });
});
