import { formatCellValue } from '../../columns/resolve-columns.js';
import type { ResolvedColumn } from '../../columns/types.js';
import type { GridModule, ModuleContext } from '../types.js';
import type { DisplayRow } from '../../layout/types.js';

/**
 * What "copy" means, when it is not simply everything.
 *
 * Defaults are chosen so that what lands in a spreadsheet matches what is on
 * the screen: the projection rather than the underlying data, so a filter and a
 * sort are respected, and each cell through its own `valueFormatter`, so a
 * price copies as the three decimal places it was displayed with rather than as
 * a float.
 */
export interface ExportOptions {
  /**
   * Which rows to take.
   *
   * - `filtered` — the rows the filter kept, in the sorted order.
   * - `all` — every row the store holds, in the sorted order, filter ignored.
   * - `selected` — the selection.
   *
   * The line between the first two is the filter and nothing else. Both include
   * the children of a collapsed group: collapsing is a way of looking at the
   * data, not a statement about which rows there are, and an export that
   * dropped them would quietly return the headings of a mostly-collapsed tree
   * and none of its contents.
   *
   * Unset takes the selection if there is one, then the filtered set.
   */
  rows?: 'selected' | 'filtered' | 'all';
  /** Column ids to include, in this order. Defaults to every visible column. */
  columns?: readonly string[];
  /** Prepend the column headings. On by default. */
  includeHeaders?: boolean;
  /** Between fields. A comma for a file, a tab for the clipboard. */
  delimiter?: string;
}

export interface ClipboardModuleOptions {
  /**
   * Bind Ctrl-C, and Cmd-C on macOS, to copy the selected rows or the focused cell. On by default.
   *
   * Turn it off to drive copying from the api alone — a toolbar button, say —
   * without the grid claiming a key the application may want.
   */
  copyOnKeyboard?: boolean;
  /**
   * Columns never copied, whatever else is asked for.
   *
   * A column with no value, such as selection's checkboxes, is left out without
   * being named here. It would paste as a column of blanks.
   */
  excludeColumns?: readonly string[];
}

/**
 * Getting data out of the grid, as text.
 *
 * Deliberately read-only: it consumes the projection and the value pipeline and
 * changes nothing, which is why it needs no cooperation from the layout, focus
 * or the tick path. It composes with selection if a module provides one and
 * works perfectly well without.
 *
 * Tab-separated for the clipboard, because that is what a spreadsheet pastes
 * natively; comma-separated for a file, because that is what one expects to be
 * handed.
 */
export class ClipboardModule<TData = unknown> implements GridModule<TData> {
  readonly id = 'clipboard';
  readonly optionKey = 'clipboard';

  private options: ClipboardModuleOptions = {};
  private context?: ModuleContext<TData>;

  configure(options: ClipboardModuleOptions | undefined): void {
    this.options = options ?? {};
  }

  init(context: ModuleContext<TData>): void {
    this.context = context;
  }

  onKeyDown(event: KeyboardEvent): boolean {
    if (!event.ctrlKey && !event.metaKey) return false;
    // Not ours if the user is in a filter input or a cell editor: they mean the
    // text they selected and the box they are typing in, not the grid beneath.
    if (isEditable(event.composedPath()[0])) return false;

    if ((event.key === 'c' || event.key === 'C') && this.options.copyOnKeyboard !== false) {
      return this.copyFromKeyboard();
    }

    return false;
  }

  /**
   * Copies the selected rows, or the focused cell when none are.
   *
   * One value is what is wanted from a cell the reader has gone to. All of the
   * rows are a copy too large to make by accident, so they have to be selected,
   * or asked for through the api.
   */
  private copyFromKeyboard(): boolean {
    if (this.selectedRowIds().length > 0) {
      void this.copy();
      return true;
    }

    const text = this.focusedText();
    if (text === undefined) return false;
    void this.write(text);
    return true;
  }

  /** What the focused cell shows. Undefined on a heading, or a cell with no value to copy. */
  private focusedText(): string | undefined {
    const { context } = this;
    const position = context?.focus.focused.get();
    if (!context || !position || position.section !== 'body') return undefined;

    const column = this.columnsFor({}).find(({ colId }) => colId === position.colId);
    const rowId = context.focus.rowAt(position)?.rowId;
    const node = rowId === undefined ? undefined : context.pipeline.store.getRowNode(rowId);
    return column && node && escape(formatCellValue(column, node), '\t');
  }

  /** Serialises to text without touching the clipboard. */
  toDelimitedText(options: ExportOptions = {}): string {
    const context = this.context;
    if (!context) return '';

    const delimiter = options.delimiter ?? ',';
    const columns = this.columnsFor(options);
    const rows = this.rowsFor(options);

    const lines: string[][] = [];
    if (options.includeHeaders !== false) {
      lines.push(columns.map((column) => column.headerName ?? column.colId));
    }
    for (const rowId of rows) {
      const node = context.pipeline.store.getRowNode(rowId);
      if (!node) continue;
      lines.push(columns.map((column) => formatCellValue(column, node)));
    }

    return lines
      .map((line) => line.map((field) => escape(field, delimiter)).join(delimiter))
      .join('\n');
  }

  /**
   * Writes to the system clipboard, tab-separated.
   *
   * Resolves false rather than throwing when the clipboard is unavailable, as
   * in an insecure context or with permission refused, and sends
   * `ls-grid-copy-failed`.
   */
  async copy(options: ExportOptions = {}): Promise<boolean> {
    const text = this.toDelimitedText({ delimiter: '\t', ...options });
    return text !== '' && this.write(text);
  }

  /** Says so when it cannot, or the reader pastes whatever was copied before. */
  private async write(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      this.context?.dispatch('ls-grid-copy-failed', { text });
      return false;
    }
  }

  apiExtension(): Record<string, unknown> {
    return {
      getClipboard: () => this.options,
      setClipboard: (options: ClipboardModuleOptions) => this.configure(options),
      getDataAsCsv: (options?: ExportOptions) =>
        this.toDelimitedText({ delimiter: ',', ...options }),
      getDataAsTsv: (options?: ExportOptions) =>
        this.toDelimitedText({ delimiter: '\t', ...options }),
      copyToClipboard: (options?: ExportOptions) => this.copy(options),
    };
  }

  /** Visible columns, minus the controls, in the order asked for. */
  private columnsFor(options: ExportOptions): readonly ResolvedColumn<TData>[] {
    const all = this.context?.getColumns() ?? [];
    const excluded = new Set(this.options.excludeColumns);

    if (!options.columns) {
      return all.filter((column) => hasValue(column) && !excluded.has(column.colId));
    }

    // Explicit order wins, and an unknown id is dropped rather than throwing:
    // a saved column list should not stop an export when a column has gone.
    return options.columns
      .map((colId) => all.find((column) => column.colId === colId))
      .filter((column): column is ResolvedColumn<TData> => column !== undefined);
  }

  /** Row ids to copy, in the order they should appear. */
  private rowsFor(options: ExportOptions): readonly string[] {
    const everything = () => this.orderedRowIds({ filtered: false });
    if (options.rows === 'all') return everything();

    const filtered = this.orderedRowIds({ filtered: true });
    if (options.rows === 'filtered') return filtered;

    const selected = this.selectedRowIds();
    if (options.rows === 'selected') return ordered(filtered, selected, everything());

    // Unspecified: whatever is selected, or the filtered set if nothing is.
    return selected.length > 0 ? ordered(filtered, selected, everything()) : filtered;
  }

  /**
   * The store's rows, filtered or not, in the sorted order.
   *
   * Built from the store rather than read off the projection, because the
   * projection has already grouped and collapsed by the time it exists — and
   * the rows a filter removed have no position in it at all. Running the
   * filter and sort stages directly gives the set without the grouping.
   *
   * Hierarchy is deliberately not reconstructed: grouping is a way of looking
   * at the data, so an export is a flat list of records, each carrying its own.
   * With no filter or sort module installed this is simply the order the data
   * was given in.
   */
  private orderedRowIds({ filtered }: { filtered: boolean }): readonly string[] {
    const store = this.context?.pipeline.store;
    if (!store) return [];

    const getNode = (id: string) => store.getRowNode(id);
    let rows: readonly DisplayRow[] = store.rows
      .get()
      .map((node) => ({ id: node.id, rowId: node.id, meta: {} }));

    const modules = this.context?.getModules() ?? [];

    if (filtered) {
      for (const module of modules) {
        rows = module.provideRowFilter?.(rows, getNode) ?? rows;
      }
    }

    for (const module of modules) {
      rows = module.provideRowSort?.(rows, getNode) ?? rows;
    }

    return rows.map((row) => row.rowId);
  }

  private selectedRowIds(): readonly string[] {
    const modules = this.context?.getModules() ?? [];
    return modules.flatMap((module) => module.provideSelectedRowIds?.() ?? []);
  }
}

/**
 * Selected rows in the order they appear, not the order they were clicked.
 *
 * Pasting a block that runs bottom to top because that is how it was
 * ctrl-clicked would be its own small betrayal.
 *
 * Anything selected but not on screen follows, in store order. A selection can
 * legitimately reach rows the projection does not show — a filter applied after
 * selecting, or a collapsed group whose children the tree-selection module
 * selected on its behalf — and copying fewer rows than the user picked is worse
 * than copying them out of view.
 */
function ordered(
  projected: readonly string[],
  selected: readonly string[],
  stored: readonly string[],
): readonly string[] {
  const wanted = new Set(selected);
  const onScreen = projected.filter((rowId) => wanted.has(rowId));

  const seen = new Set(onScreen);
  const offScreen = stored.filter((rowId) => wanted.has(rowId) && !seen.has(rowId));

  return [...onScreen, ...offScreen];
}

/** Whether a column shows data. One with none of these holds a control. */
function hasValue<TData>(column: ResolvedColumn<TData>): boolean {
  return Boolean(column.field ?? column.valueGetter ?? column.valueFormatter);
}

/** Quotes a field only when it would otherwise break the row. */
function escape(field: string, delimiter: string): string {
  if (!field.includes(delimiter) && !field.includes('"') && !/[\n\r]/.test(field)) return field;
  return `"${field.replaceAll('"', '""')}"`;
}

function isEditable(target: EventTarget | undefined): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable
  );
}
