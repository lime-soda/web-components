import { describe, expect, it, vi } from 'vite-plus/test';
import { resolveColumns } from '../../columns/resolve-columns.js';
import { GridPipeline } from '../../pipeline/grid-pipeline.js';
import { ModuleRegistry } from '../module-registry.js';
import { SelectionModule } from '../selection/selection-module.js';
import { SortModule } from '../sort/sort-module.js';
import { FilterModule } from '../filter/filter-module.js';
import { TreeModule } from '../tree/tree-module.js';
import { ClipboardModule } from './clipboard-module.js';
import type { ColumnDefs } from '../../columns/types.js';
import type { GridModule } from '../types.js';
import { withOptions } from '../../testing/with-options.js';

/**
 * Getting data out, as text.
 *
 * The module is read-only, so what is worth testing is what it decides: which
 * rows, which columns, in what order, and how a field that would break the
 * format is escaped — which for financial data is not a corner case, since a
 * formatted number carries thousands separators.
 */

interface Drink {
  id: string;
  instrument: string;
  size: number;
  price: number;
}

const data: Drink[] = [
  { id: 'a', instrument: 'Lime No. 4', size: 1_500_000, price: 101.25 },
  { id: 'b', instrument: 'Lime No. 1', size: 250_000, price: 98.5 },
  { id: 'c', instrument: 'Cola No. 2', size: 3_000_000, price: 100.125 },
];

/** The read-only columns every copy test uses. Paste needs editable ones. */
const readOnlyColumns: ColumnDefs<Drink> = [
  { field: 'instrument', headerName: 'Instrument' },
  {
    field: 'size',
    headerName: 'Size',
    valueFormatter: ({ value }) => value!.toLocaleString('en-GB'),
  },
  { field: 'price', headerName: 'Price', valueFormatter: ({ value }) => value!.toFixed(3) },
];

const setup = (modules: GridModule<Drink>[] = [], columns: ColumnDefs<Drink> = readOnlyColumns) => {
  const dispatch = vi.fn();
  const pipeline = new GridPipeline<Drink>({ getRowId: (d) => d.id });
  pipeline.store.setRowData(data);

  const clipboard = new ClipboardModule<Drink>();
  const registry = new ModuleRegistry<Drink>({
    pipeline,
    getColumns: () => resolveColumns<Drink>(columns),
    dispatch,
  });
  for (const module of modules) registry.register(module);
  registry.register(clipboard);
  registry.start();
  pipeline.projector.rows.get();

  return { clipboard, registry, pipeline, dispatch };
};

const lines = (text: string) => text.split('\n');

describe('ClipboardModule', () => {
  it('copies every row with its headings', () => {
    const { clipboard } = setup();

    const rows = lines(clipboard.toDelimitedText());

    expect(rows[0]).toBe('Instrument,Size,Price');
    expect(rows).toHaveLength(4);
  });

  it('formats each cell the way the screen does', () => {
    // Not the raw value: a price shown to three decimals copies that way, and a
    // size copies with its separators, so a paste matches what was read.
    const { clipboard } = setup();

    expect(clipboard.toDelimitedText({ includeHeaders: false })).toContain('101.250');
  });

  it('quotes a field the delimiter would otherwise split', () => {
    // 1,500,000 through a comma-separated export is three columns unless quoted,
    // which would silently shift every column after it.
    const { clipboard } = setup();

    const row = lines(clipboard.toDelimitedText({ includeHeaders: false }))[0]!;

    expect(row).toContain('"1,500,000"');
    expect(row.split(',')).toHaveLength(5); // the quoted field still contains commas
  });

  it('leaves fields alone when a tab separates them', () => {
    // The clipboard format has no such collision, so quoting would be noise in
    // the spreadsheet cell.
    const { clipboard } = setup();

    const row = lines(clipboard.toDelimitedText({ delimiter: '\t', includeHeaders: false }))[0]!;

    expect(row).toContain('1,500,000');
    expect(row).not.toContain('"');
  });

  it('doubles a quote already in the value', () => {
    const { clipboard, pipeline } = setup();
    pipeline.store.applyTransaction({
      update: [{ id: 'a', instrument: 'Lime 4% "extra fizz"', size: 1, price: 1 }],
    });
    pipeline.projector.rows.get();

    expect(clipboard.toDelimitedText()).toContain('"Lime 4% ""extra fizz"""');
  });

  it('applies the filter and the sort', () => {
    const sort = new SortModule<Drink>();
    const filter = new FilterModule<Drink>();
    const { clipboard } = setup([sort, filter]);

    filter.configure((row) => row.instrument.includes('Lime'));
    sort.setSortModel([{ colId: 'price', direction: 'asc' }]);

    const rows = lines(clipboard.toDelimitedText({ includeHeaders: false }));

    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('Lime No. 1'); // 98.5 sorts first
  });

  it('copies the selection when there is one, and everything when there is not', () => {
    const selection = new SelectionModule<Drink>();
    const { clipboard } = setup([selection]);

    expect(lines(clipboard.toDelimitedText({ includeHeaders: false }))).toHaveLength(3);

    selection.setRowSelected('c', true);

    expect(lines(clipboard.toDelimitedText({ includeHeaders: false }))).toHaveLength(1);
  });

  it('copies selected rows in the order they appear, not the order they were picked', () => {
    const selection = new SelectionModule<Drink>();
    const { clipboard } = setup([selection]);

    selection.setRowSelected('c', true);
    selection.setRowSelected('a', true);

    const rows = lines(clipboard.toDelimitedText({ includeHeaders: false }));

    expect(rows[0]).toContain('Lime No. 4'); // 'a' is first in the projection
  });

  it('works with no selection module at all', () => {
    // The point of it being standalone: nothing here declares a selection, and
    // asking for one falls back rather than throwing.
    const { clipboard } = setup();

    expect(lines(clipboard.toDelimitedText({ rows: 'selected' }))).toHaveLength(1); // headers only
    expect(lines(clipboard.toDelimitedText({ rows: 'all', includeHeaders: false }))).toHaveLength(
      3,
    );
  });

  it('includes the children of a collapsed group', () => {
    // Collapsing is a way of looking at the data, not a statement about which
    // rows exist. An export that respected it would hand back the headings of a
    // mostly-collapsed tree and none of its contents.
    const tree = withOptions(new TreeModule<Drink>(), {
      getParentId: () => null,
      defaultExpanded: false,
    });
    const { clipboard } = setup([tree]);

    const rows = lines(clipboard.toDelimitedText({ rows: 'filtered', includeHeaders: false }));

    expect(rows).toHaveLength(3);
  });

  it('separates the filtered set from everything the grid holds', () => {
    // The distinction the api needs, and the filter is the whole of it.
    // Exporting a filtered grid and silently getting only the filtered rows —
    // or only the unfiltered ones — are both wrong depending on what was asked
    // for.
    const filter = new FilterModule<Drink>();
    const { clipboard } = setup([filter]);

    filter.configure((row) => row.instrument.includes('Lime'));

    expect(
      lines(clipboard.toDelimitedText({ rows: 'filtered', includeHeaders: false })),
    ).toHaveLength(2);
    expect(lines(clipboard.toDelimitedText({ rows: 'all', includeHeaders: false }))).toHaveLength(
      3,
    );
  });

  it('keeps the sort when exporting everything', () => {
    // The rows a filter removed have no position in the projection, so the
    // order cannot be read off it — the sort is reapplied to the full set.
    const sort = new SortModule<Drink>();
    const filter = new FilterModule<Drink>();
    const { clipboard } = setup([sort, filter]);

    sort.setSortModel([{ colId: 'price', direction: 'desc' }]);
    filter.configure((row) => row.instrument.includes('Lime'));

    const rows = lines(clipboard.toDelimitedText({ rows: 'all', includeHeaders: false }));

    expect(rows).toHaveLength(3);
    // 101.25, then 100.125 — the filtered-out Cola — then 98.5.
    expect(rows[0]).toContain('Lime No. 4');
    expect(rows[1]).toContain('Cola No. 2');
    expect(rows[2]).toContain('Lime No. 1');
  });

  it('falls back to the order it was given when nothing sorts', () => {
    const { clipboard } = setup();

    const rows = lines(clipboard.toDelimitedText({ rows: 'all', includeHeaders: false }));

    expect(rows[0]).toContain('Lime No. 4');
    expect(rows[2]).toContain('Cola No. 2');
  });

  it('exports everything without needing a selection', () => {
    const selection = new SelectionModule<Drink>();
    const { clipboard } = setup([selection]);

    selection.setRowSelected('a', true);

    // Something is selected, but `all` overrides the default rather than
    // intersecting with it.
    expect(lines(clipboard.toDelimitedText({ rows: 'all', includeHeaders: false }))).toHaveLength(
      3,
    );
  });

  it('keeps selected rows the filter has hidden', () => {
    // Select, then filter: the rows are still selected and the user still
    // believes they picked them, so copying fewer than that loses data.
    const filter = new FilterModule<Drink>();
    const selection = new SelectionModule<Drink>();
    const { clipboard } = setup([filter, selection]);

    selection.setRowSelected('c', true); // Cola
    filter.configure((row) => row.instrument.includes('Lime')); // hides it

    const rows = lines(clipboard.toDelimitedText({ rows: 'selected', includeHeaders: false }));

    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain('Cola No. 2');
  });

  it('leaves out a column with no value, whatever else is excluded', () => {
    // A control, such as selection's checkboxes, would paste as blanks.
    const { clipboard } = setup(
      [],
      [...new SelectionModule<Drink>().provideColumns(), ...readOnlyColumns],
    );

    expect(clipboard.toDelimitedText().split('\n')[0]).toBe('Instrument,Size,Price');

    clipboard.configure({ excludeColumns: ['size'] });
    expect(clipboard.toDelimitedText().split('\n')[0]).toBe('Instrument,Price');
  });

  it('takes an explicit column order, and ignores ids that have gone', () => {
    const { clipboard } = setup();

    const header = clipboard
      .toDelimitedText({ columns: ['price', 'nonexistent', 'instrument'] })
      .split('\n')[0];

    expect(header).toBe('Price,Instrument');
  });

  describe('Ctrl-C', () => {
    const press = (
      modules: GridModule<Drink>[] = [],
      position?: { rowKey: string; colId: string },
    ) => {
      const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
      vi.stubGlobal('navigator', { clipboard: { writeText } });
      vi.stubGlobal('HTMLElement', class {});
      const { clipboard, registry } = setup(modules, [...readOnlyColumns, { colId: 'buttons' }]);
      if (position) {
        registry.focus.focus({ instanceId: 'instance-0', section: 'body', ...position });
      }
      const event = { key: 'c', ctrlKey: true, composedPath: () => [] } as unknown as KeyboardEvent;
      const claimed = clipboard.onKeyDown(event);
      vi.unstubAllGlobals();
      return { claimed, text: writeText.mock.lastCall?.[0] };
    };

    it('takes the focused cell as it reads, when no row is selected', () => {
      expect(press([], { rowKey: 'b', colId: 'size' })).toEqual({ claimed: true, text: '250,000' });
    });

    it('takes the selected rows over the focused cell', () => {
      const selection = withOptions(new SelectionModule<Drink>(), {});
      selection.setState(['a']);

      const { text } = press([selection], { rowKey: 'b', colId: 'size' });

      expect(lines(text!)).toHaveLength(2);
      expect(text).toContain('Lime No. 4');
    });

    it.each([
      ['nothing has focus', undefined],
      ['the cell has no value of its own', { rowKey: 'b', colId: 'buttons' }],
    ])('leaves the key alone when %s', (_, position) => {
      expect(press([], position)).toEqual({ claimed: false, text: undefined });
    });
  });

  it('says so when the clipboard refuses, with what was to be copied', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('no')) } });
    const { clipboard, dispatch } = setup();

    const copied = await clipboard.copy({ columns: ['instrument'], includeHeaders: false });
    vi.unstubAllGlobals();

    expect(copied).toBe(false);
    expect(dispatch).toHaveBeenCalledWith('ls-grid-copy-failed', {
      text: 'Lime No. 4\nLime No. 1\nCola No. 2',
    });
  });
});
