# Modules

Each feature beyond the grid itself is a module. Import it, make one, and pass it in
`modules`:

```ts
import { SelectionModule } from '@lime-soda/grid/selection';
import { SortModule } from '@lime-soda/grid/sort';

grid.gridOptions = {
  columns,
  modules: [new SortModule<Quote>(), new SelectionModule<Quote>()],
  sort: { multiSort: false },
  selection: { mode: 'single' },
};
```

`modules` is read once, when the grid is first given its options. Modules cannot be added or
removed after that.

## Settings

Every module is set in the same two ways: under its own key in the options, or with its
setter in the api.

| Module                | Option          | Api                                       |
| --------------------- | --------------- | ----------------------------------------- |
| `TreeModule`          | `tree`          | `getTree()` `setTree()`                   |
| `SortModule`          | `sort`          | `getSort()` `setSort()`                   |
| `FilterModule`        | `filter`        | `getFilter()` `setFilter()`               |
| `SelectionModule`     | `selection`     | `getSelection()` `setSelection()`         |
| `TreeSelectionModule` | `treeSelection` | `getTreeSelection()` `setTreeSelection()` |
| `CellFlashModule`     | `cellFlash`     | `getCellFlash()` `setCellFlash()`         |
| `ClipboardModule`     | `clipboard`     | `getClipboard()` `setClipboard()`         |
| `EditModule`          | `edit`          | `getEdit()` `setEdit()`                   |

Settings go in the options, not in `new SortModule()`. The option for a module that is not in
`modules` throws, as does one the grid does not know.

Both ways replace all of a module's settings. To change one, spread the rest:

```ts
grid.api.setSelection({ ...grid.api.getSelection(), mode: 'single' });
```

Changing `gridOptions` keeps what the api has set, unless that option is itself different.
A function written inline is different every time, so keep functions such as `getParentId`
outside the code that builds the options.

## Types

Importing a module adds its options, column settings, methods and events to the grid's types.
If `grid.api.setSortModel` is a type error, `@lime-soda/grid/sort` is not imported.

## Saving what the reader has done

```ts
import type { GridState } from '@lime-soda/grid';

const save = () => localStorage.setItem('grid', JSON.stringify(grid.api.getState()));

grid.addEventListener('ls-grid-ready', () => {
  const saved = localStorage.getItem('grid');
  if (saved) grid.api.setState(JSON.parse(saved) as GridState);

  grid.addEventListener('ls-grid-sort-changed', save);
  grid.addEventListener('ls-grid-selection-changed', save);
  grid.addEventListener('ls-grid-expansion-changed', save);
});
```

Restore once the rows are loaded. With the example above, set `rowData` before the grid is
ready. If the rows come later, set them, wait for `grid.updateComplete` and then restore.
Otherwise a tree's `defaultExpanded` opens the rows as they arrive, over what was saved.

`setState` sends the same events as a reader's change would. Ids of rows that no longer exist
are kept, so check them if you use `getSelectedRows()` straight after.

| Key         | Holds                    |
| ----------- | ------------------------ |
| `sort`      | The sort, as a list      |
| `selection` | Ids of the selected rows |
| `tree`      | Ids of the expanded rows |

State for a module that is not installed is ignored. A module of your own can
[add its own](./writing-a-module.md).

## Size

What each adds to a page, minified and gzipped. An import that is not used adds nothing.

| Imports            | Size    |
| ------------------ | ------- |
| The grid, with Lit | 33.2 kB |
| `sort`             | 1.9 kB  |
| `filter`           | 0.3 kB  |
| `tree`             | 2.6 kB  |
| `selection`        | 5.3 kB  |
| `selection/tree`   | 0.9 kB  |
| `edit`             | 7.2 kB  |
| `clipboard`        | 0.9 kB  |
| `cell-flash`       | 0.7 kB  |
| Everything         | 48.1 kB |
