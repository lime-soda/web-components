# API

What the grid itself has. A block of rows is called an instance here. Each module adds to the options, the columns, the methods and the
events, and lists what it adds on its own page.

## The element

`ls-grid` has three properties and no attributes.

<!-- api element ls-grid properties -->

| Name          | Type                              | Description                                                                            |
| ------------- | --------------------------------- | -------------------------------------------------------------------------------------- |
| `gridOptions` | `GridOptions<TData> \| undefined` | The columns, the modules and every setting. Set a new object to change it.             |
| `rowData`     | `readonly TData[] \| undefined`   | The rows. Setting it replaces them all; for a feed, use `api.applyTransaction`.        |
| `api`         | `GridApi<TData>`                  | The grid's methods. Throws until `gridOptions` has been set and the grid has rendered. |

<!-- /api -->

`rowData` and `gridOptions` can be set in either order, before or after the grid is in the page.

The grid can be moved, or taken out of the page and put back later. It keeps its rows, its
settings and its scroll position, and the same `api`, which works while it is out of the page
too. An open editor is closed without saving.

## Options

`grid.gridOptions`. To change something later, set a new object with everything in it:

```ts
grid.gridOptions = { ...grid.gridOptions!, layout: 'stack' };
```

The rows, and what the reader has sorted, selected or opened, are kept.

<!-- api type CoreGridOptions -->

| Name             | Type                           | Description                                                                                           |
| ---------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `defaultColDef?` | `ColumnDef<TData>`             | Settings every column starts from. A column's own win.                                                |
| `columns`        | `ColumnDefs<TData>`            | The columns, in the order they are shown.                                                             |
| `getRowId?`      | `(data: TData) => string`      | A row's id. Unset, it is the row's own `id`, and a row without one throws.                            |
| `modules?`       | `readonly GridModule<TData>[]` | The features to add. Each is imported from its own entry point.                                       |
| `layout?`        | `'flow' \| 'stack'`            | `flow` fills the height and then starts another block beside it. `stack` scrolls down.                |
| `rowHeight?`     | `number`                       | Height of a row, in px. 24 unless set.                                                                |
| `headerHeight?`  | `number`                       | Height of the headings, in px. 24 unless set.                                                         |
| `instanceGap?`   | `number`                       | Space between the blocks of the `flow` layout, in px. 8 unless set.                                   |
| `maxInstances?`  | `number`                       | The most blocks the `flow` layout makes. Rows past the last are not shown, and are counted beside it. |
| `keyboard?`      | `KeyboardOptions<TData>`       | How the keyboard moves between cells.                                                                 |
| `ariaLabel?`     | `string`                       | The grid's name, read out by screen readers. An `aria-label` on the element does the same.            |
| `labels?`        | `Partial<GridLabels>`          | The words the grid uses, for another language. Those left out stay in English.                        |

<!-- /api -->

Column settings are in [Columns](./columns.md#every-setting).

## Methods

`grid.api`.

<!-- api type CoreGridApi -->

| Method                                                                                         | Description                                                                                 |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `applyTransaction(transaction: RowTransaction<TData>): TransactionResult`                      | Adds, updates and removes rows. An update replaces the row with the same id.                |
| `setRowData(data: readonly TData[]): TransactionResult`                                        | Replaces every row.                                                                         |
| `getRow(id: string): TData \| undefined`                                                       | A row's data.                                                                               |
| `getRowCount(): number`                                                                        | How many rows the grid holds, shown or not.                                                 |
| `getOption<K extends FeatureOption>(name: K): GridOptions<TData>[K] \| undefined`              | The settings of a feature, or undefined where none were given.                              |
| `setOption<K extends FeatureOption>(name: K, value: GridOptions<TData>[K] \| undefined): void` | Replaces the settings of a feature, as the same key in the grid options does.               |
| `setColumnDefs(defs: ColumnDefs<TData>): void`                                                 | Replaces the columns, which is how to reorder, resize or hide them.                         |
| `getColumns(): readonly ResolvedColumn<TData>[]`                                               | The columns with their defaults filled in, including any a module added.                    |
| `getCellFromEvent(event: Event): EventCell<TData> \| undefined`                                | The cell an event happened in, such as a `click`, a `dblclick` or a `contextmenu`.          |
| `getColumnFromEvent(event: Event): ResolvedColumn<TData> \| undefined`                         | The column an event happened in, whether in a cell or on a heading.                         |
| `getLayout(): LayoutResult`                                                                    | Which rows are in which block. Mainly for tests.                                            |
| `getRowIdsInView(): readonly string[]`                                                         | Ids of the rows in view, and of the few close to it that are drawn ready.                   |
| `scrollToRow(id: string): void`                                                                | Scrolls until the row is in view.                                                           |
| `refresh(): void`                                                                              | Filters, sorts and draws again. For when something they read from outside the rows changed. |
| `getModule<T extends GridModule<TData>>(id: string): T \| undefined`                           | An installed module, by its id.                                                             |
| `getState(): GridState`                                                                        | Everything worth persisting, keyed by the module that owns it.                              |
| `setState(state: GridState): void`                                                             | Restores state produced by `getState`.                                                      |

<!-- /api -->

## Events

Sent from the element. They bubble. Those of the mouse are [below](#clicks-and-other-mouse-events).

<!-- api element ls-grid events -->

| Event                          | Sent when                                                          |
| ------------------------------ | ------------------------------------------------------------------ |
| `ls-grid-ready`                | The grid is ready and its api can be used                          |
| `ls-grid-data-changed`         | Rows were added, changed or removed                                |
| `ls-grid-rows-in-view-changed` | Rows came into view or left it, by scrolling or otherwise          |
| `ls-grid-sort-changed`         | The sort model changed (sort module)                               |
| `ls-grid-filter-changed`       | A filter was set or cleared (filter module)                        |
| `ls-grid-expansion-changed`    | A row was expanded or collapsed (tree module)                      |
| `ls-grid-selection-changed`    | The selection changed (selection module)                           |
| `ls-grid-copy-failed`          | The clipboard refused a copy (clipboard module)                    |
| `ls-grid-cell-edit-started`    | An editor was opened (edit module)                                 |
| `ls-grid-cell-edit-stopped`    | An editor was closed, committed or not (edit module)               |
| `ls-grid-cell-edit-refused`    | An edit was not saved, as its value was not accepted (edit module) |
| `ls-grid-cell-value-changed`   | An edit wrote a value to the row (edit module)                     |

<!-- /api -->

`ls-grid-ready` has `{ api }` as its `detail`, but its type does not know your row. Use `grid.api`,
which does. `ls-grid-data-changed` has `{ result }`, the
[result of the transaction](./rows.md#a-transaction-and-its-result). It is sent just
after the rows change, whether through the api, by setting `rowData` or by a module, and once
for changes made together. `ls-grid-rows-in-view-changed` is for
[following only the rows in view](./rows.md#only-the-rows-in-view). The page of each module has the `detail` of its events.

## Clicks and other mouse events

Listen for the browser's own events on the grid, and ask which cell one is from:

```ts
grid.addEventListener('contextmenu', (event) => {
  const cell = grid.api.getCellFromEvent(event);
  if (!cell) return; // a heading, or the space after the rows

  event.preventDefault();
  openMenu({ x: event.clientX, y: event.clientY, quote: cell.node?.data });
});
```

It works for any event: `click`, `dblclick`, `contextmenu`, `pointerover`, `drop`. Ask in the
listener and not after an `await`, as the browser then no longer says where it happened.

`getColumnFromEvent` gives the column, and works on a heading too.

<!-- api type EventCell -->

| Name      | Type                          | Description                                                                                  |
| --------- | ----------------------------- | -------------------------------------------------------------------------------------------- |
| `row`     | `DisplayRow`                  | The row as the grid shows it. Its `rowId` is the id for the api.                             |
| `node`    | `RowNode<TData> \| undefined` | The row's id and data.                                                                       |
| `column`  | `ResolvedColumn<TData>`       | The column it is in.                                                                         |
| `value`   | `unknown`                     | What the cell holds, before it is formatted.                                                 |
| `element` | `HTMLElement`                 | The cell's element, to put a menu or a tooltip beside. Scrolling may give it to another row. |

<!-- /api -->

A click in an open editor or on a checkbox does not reach the grid.
