# Copy and export

```ts
import { ClipboardModule } from '@lime-soda/grid/clipboard';

grid.gridOptions = { columns, modules: [new ClipboardModule<Quote>()] };
```

Ctrl-C, or Cmd-C on macOS, copies the selected rows, or the focused cell if none are
selected. Rows paste into a spreadsheet as cells.

The methods copy every row shown if none are selected.

A browser can refuse a copy, and the reader would then paste whatever was copied before. The
grid sends `ls-grid-copy-failed` so that you can say so. Its `detail` is `{ text }`, what was
to be copied.

From code:

```ts
await grid.api.copyToClipboard();

const csv = grid.api.getDataAsCsv({ rows: 'all', columns: ['instrument', 'price'] });
```

To save it as a file:

```ts
const link = document.createElement('a');
link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
link.download = 'quotes.csv';
link.click();
URL.revokeObjectURL(link.href);
```

Values are written as they read on screen, with each column's `valueFormatter`.

`rows` says which to take:

| `rows`     | Takes                                                       |
| ---------- | ----------------------------------------------------------- |
| not set    | The selected rows, or the filtered ones if none are         |
| `selected` | The selected rows, including any the filter now hides       |
| `filtered` | The rows the filter shows, including those in closed groups |
| `all`      | Every row, filtered out or not                              |

All are in the order the grid is sorted in. The headings of a [tree](./tree.md) are rows, so they
are included unless the filter leaves them out, or they are not selected. The checkbox column
never is.

## Options

Set under `clipboard` in the grid options, or with `setClipboard`.

<!-- api type ClipboardModuleOptions modules/clipboard -->

| Name              | Type                | Description                                                                                    |
| ----------------- | ------------------- | ---------------------------------------------------------------------------------------------- |
| `copyOnKeyboard?` | `boolean`           | Bind Ctrl-C, and Cmd-C on macOS, to copy the selected rows or the focused cell. On by default. |
| `excludeColumns?` | `readonly string[]` | Columns never copied, whatever else is asked for.                                              |

<!-- /api -->

## Methods

<!-- api type GridApi modules/clipboard -->

| Method                                                       | Description                                                          |
| ------------------------------------------------------------ | -------------------------------------------------------------------- |
| `getClipboard(): Readonly<ClipboardModuleOptions>`           | The clipboard settings.                                              |
| `setClipboard(options: ClipboardModuleOptions): void`        | Replaces the settings, as `clipboard` in the grid options does.      |
| `getDataAsCsv(options?: ExportOptions): string`              | The grid as comma-separated text, formatted as it appears on screen. |
| `getDataAsTsv(options?: ExportOptions): string`              | The same, tab-separated — what a spreadsheet pastes natively.        |
| `copyToClipboard(options?: ExportOptions): Promise<boolean>` | Writes to the system clipboard. False when the clipboard refused.    |

<!-- /api -->

Each takes these:

<!-- api type ExportOptions modules/clipboard -->

| Name              | Type                                | Description                                                             |
| ----------------- | ----------------------------------- | ----------------------------------------------------------------------- |
| `rows?`           | `'selected' \| 'filtered' \| 'all'` | Which rows to take.                                                     |
| `columns?`        | `readonly string[]`                 | Column ids to include, in this order. Defaults to every visible column. |
| `includeHeaders?` | `boolean`                           | Prepend the column headings. On by default.                             |
| `delimiter?`      | `string`                            | Between fields. A comma for a file, a tab for the clipboard.            |

<!-- /api -->
