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

The modules are chosen when the grid is first given its options. Adding or removing one after
that throws, so make a new grid.

## Settings

A module goes by one name. Its settings are under that name in the options, its methods are
under it in the api, and so is its saved state:

| Module                | Name            | Methods              |
| --------------------- | --------------- | -------------------- |
| `TreeModule`          | `tree`          | `grid.api.tree`      |
| `SortModule`          | `sort`          | `grid.api.sort`      |
| `FilterModule`        | `filter`        |                      |
| `SelectionModule`     | `selection`     | `grid.api.selection` |
| `TreeSelectionModule` | `treeSelection` |                      |
| `CellFlashModule`     | `cellFlash`     |                      |
| `ClipboardModule`     | `clipboard`     | `grid.api.clipboard` |
| `EditModule`          | `edit`          | `grid.api.edit`      |

To change the settings later, use `setOption`. It is the same for every module, for
[one of your own](./writing-a-module.md), and for `keyboard`:

```ts
grid.api.setOption('sort', { multiSort: false });
```

Settings go in the options, not in `new SortModule()`. The option for a module that is not in
`modules` throws, as does one the grid does not know.

Either way replaces all of a module's settings. To change one, spread the rest:

```ts
grid.api.setOption('selection', { ...grid.api.getOption('selection'), mode: 'single' });
```

Changing `gridOptions` keeps what the api has set, unless that option is itself different. It
is the same for the columns set with `setColumnDefs`. A function written inline is different
every time, so keep functions such as `getParentId` outside the code that builds the options.

## Types

Importing a module adds its options, column settings, methods and events to the grid's types.
If `grid.api.sort` is a type error, `@lime-soda/grid/sort` is not imported.

The types cannot tell which modules a grid was given. With one that is imported but not in
`modules`, `grid.api.sort` is `undefined`.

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
are kept, so check them if you use `selection.getRowIds()` straight after.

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
