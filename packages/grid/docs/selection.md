# Selection

```ts
import { SelectionModule } from '@lime-soda/grid/selection';

grid.gridOptions = { columns, modules: [new SelectionModule<Quote>()] };

grid.addEventListener('ls-grid-selection-changed', ({ detail }) => {
  console.log(detail.count, detail.selected);
});
```

This adds a column of checkboxes on the left, with one in the heading for every row.
`selected` is a list of row ids. `grid.api.getRow(id)` gives the row.

## With the mouse and keyboard

| Action                                  | Does                                  |
| --------------------------------------- | ------------------------------------- |
| Click a checkbox                        | Adds or removes the row               |
| Ctrl-click a row, or Cmd-click on macOS | Adds or removes the row               |
| Shift-click a row or a checkbox         | Selects from the last row to this one |
| Space or Enter on a checkbox cell       | Adds or removes the row               |
| The same on the checkboxes' heading     | Selects every row, or none            |
| Click a row, with `clickToSelect` on    | Selects the row and no other          |

## One row at a time

```ts
grid.gridOptions = {
  columns,
  modules: [new SelectionModule<Quote>()],
  selection: { mode: 'single', checkboxColumn: false, clickToSelect: true },
};
```

The checkboxes, the mode and `clickToSelect` are separate settings, so any mixture works.
On a touch screen there is no Ctrl key, so with `clickToSelect` set `selectionWithoutKeys`
as well to let people pick several rows.

## Rows that cannot be selected

```ts
grid.api.setSelection({ isSelectable: (rowId) => !closed.has(rowId) });
```

Its second argument is what other modules know about the row. With the tree module that is
`depth`, `hasChildren` and `isExpanded`.

## Groups

On its own the module selects each row for itself. With
[tree data](./tree.md), add a second module to have a heading stand for the rows under it:

```ts
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { TreeModule } from '@lime-soda/grid/tree';

const getParentId = (row: Quote) => row.groupId;

grid.gridOptions = {
  columns,
  modules: [
    new TreeModule<Quote>(),
    new SelectionModule<Quote>(),
    new TreeSelectionModule<Quote>(),
  ],
  tree: { getParentId },
  treeSelection: { getParentId },
};
```

Selecting a heading then selects its rows, and the heading's checkbox shows a dash when only
some of them are. `selected` holds those rows and not the heading.

Give both modules the same `getParentId`. They do not share it, because either can be used
without the other.

`scope` in `treeSelection` says what a heading stands for:

| `scope`                          | Selecting a heading selects                              |
| -------------------------------- | -------------------------------------------------------- |
| `filteredChildren` (the default) | Every row under it that the filter shows, open or closed |
| `children`                       | Every row under it, filtered out or not                  |
| `self`                           | The heading alone                                        |

## Options

Set under `selection` in the grid options, or with `setSelection`.

<!-- api type SelectionModuleOptions modules/selection -->

| Name                    | Type                                                                  | Description                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `mode?`                 | `'single' \| 'multi'`                                                 | `multi` or `single`. Defaults to `multi`.                                                                                                 |
| `checkboxColumn?`       | `boolean`                                                             | Add a leading checkbox column. On by default, in either mode.                                                                             |
| `checkboxColumnWidth?`  | `number`                                                              | Width of that column in px. Defaults to 28.                                                                                               |
| `clickToSelect?`        | `boolean`                                                             | Select a row with a plain click anywhere in it. Off by default.                                                                           |
| `selectionWithoutKeys?` | `boolean`                                                             | Make a plain row click add to the selection instead of replacing it, so several rows can be selected without Ctrl or Cmd. Off by default. |
| `labels?`               | `Partial<SelectionLabels>`                                            | What the checkboxes and their heading are called, for another language.                                                                   |
| `isSelectable?`         | `(rowId: string, meta: Readonly<Record<string, unknown>>) => boolean` | Rows that may never be selected.                                                                                                          |

<!-- /api -->

Under `treeSelection`, or with `setTreeSelection`:

<!-- api type TreeSelectionModuleOptions modules/selection/tree -->

| Name          | Type                                                          | Description                                               |
| ------------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| `getParentId` | `(data: TData, rowId: string) => string \| null \| undefined` | A row's parent. Returning `null` marks a root.            |
| `scope?`      | `'self' \| 'children' \| 'filteredChildren'`                  | What a parent stands for. Defaults to `filteredChildren`. |

<!-- /api -->

## Methods

<!-- api type GridApi modules/selection -->

| Method                                                                | Description                                                            |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `getSelection(): Readonly<SelectionModuleOptions>`                    | The selection settings. For the rows, use `getSelectedRows`.           |
| `setSelection(options: SelectionModuleOptions): void`                 | Replaces the settings, as `selection` in the grid options does.        |
| `isRowSelected(rowId: string): boolean`                               | True only when every id the row stands for is selected.                |
| `getRowSelectionState(rowId: string): SelectionState`                 | 'checked' \| 'indeterminate' \| 'unchecked'.                           |
| `getSelectedRows(): readonly string[]`                                | Ids of the selected rows, in the order they were selected.             |
| `getSelectedCount(): number`                                          | How many rows are selected.                                            |
| `setRowSelected(rowId: string, selected: boolean): void`              | Selects or deselects one row.                                          |
| `setRowsSelected(rowIds: readonly string[], selected: boolean): void` | Selects or deselects several rows as one change.                       |
| `toggleRowSelected(rowId: string): void`                              | Selects the row if it is not selected, and deselects it if it is.      |
| `selectAll(): void`                                                   | Selects every row in the current projection, so filters are respected. |
| `clearSelection(): void`                                              | Deselects every row.                                                   |

<!-- /api -->

## Events

| Event                       | Sent when                 | `detail`              |
| --------------------------- | ------------------------- | --------------------- |
| `ls-grid-selection-changed` | The selected rows changed | `{ selected, count }` |
