# @lime-soda/grid

`ls-grid` is a data grid for screens full of changing numbers. It handles thousands of
rows and many updates a frame, and lays rows out sideways: they fill the height of the
grid, then carry on in another block beside it.

```
┌─ Block 1 ──────────────┐ ┌─ Block 2 ──────────────┐ ┌─ Block 3 ──────────────┐
│ Drink          Vol  Px │ │ Drink          Vol  Px │ │ Drink          Vol  Px │
├────────────────────────┤ ├────────────────────────┤ ├────────────────────────┤
│ ▾ Lime Sodas           │ │ ▾ Lime Sodas           │ │ ▾ Colas                │
│   Lime No. 4    7k 101 │ │   Lime No. 1    3k  98 │ │   Cola No. 2    5k 100 │
│   Lime No. 0    5k 103 │ │   Lime No. 3    9k 104 │ │   Cola No. 0    2k  99 │
└────────────────────────┘ └────────────────────────┘ └────────────────────────┘
                   scroll →
```

So one grid fills a wide monitor. A group that does not fit in a block has its heading
repeated at the top of the next. An ordinary grid that scrolls down is a
[setting](./docs/layouts.md).

Use it for rows that people scan, sort, select or edit. For a few rows that do not change,
use a `<table>`.

## Install

```sh
npm install @lime-soda/grid @lime-soda/tokens
```

## Example

Give the grid a height. It fills the space it has, and has none of its own.

```html
<ls-grid style="height: 400px"></ls-grid>
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/grid/layouts';
import type { ColumnDef, Grid } from '@lime-soda/grid';
import { SortModule } from '@lime-soda/grid/sort';

interface Quote {
  id: string;
  instrument: string;
  price: number;
}

const columns: ColumnDef<Quote>[] = [
  { field: 'instrument', width: 200 },
  { field: 'price', width: 100, valueType: 'number' },
];

const grid = document.querySelector<Grid<Quote>>('ls-grid')!;

grid.gridOptions = {
  columns,
  modules: [new SortModule<Quote>()],
  ariaLabel: 'Quotes',
};
grid.rowData = [
  { id: 'LIME4', instrument: 'Lime No. 4', price: 101.25 },
  { id: 'COLA2', instrument: 'Cola No. 2', price: 99.8 },
];

// The api is there once the grid has rendered.
grid.addEventListener('ls-grid-ready', () => {
  grid.api.applyTransaction({
    update: [{ id: 'LIME4', instrument: 'Lime No. 4', price: 101.5 }],
  });
});
```

Four things to know:

- **Import a layout.** `@lime-soda/grid/layouts` registers the element. `@lime-soda/grid`
  alone has the types and classes, and registers nothing.
- **`gridOptions`, `rowData` and `api` are properties**, so set them from script and not as
  attributes.
- **`grid.api` throws until the grid has rendered.** Wait for `ls-grid-ready`, or for
  `await grid.updateComplete` after setting `gridOptions`.
- **The theme is light until you say otherwise**, with
  [`color-scheme`](../../support/tokens/#light-and-dark).

## What is built in, and what you add

The grid itself draws columns and rows, updates them, and handles the keyboard. Everything
else is a module with an import of its own, so a page downloads only what it uses.

| To                                      | Import                           | Read                                    |
| --------------------------------------- | -------------------------------- | --------------------------------------- |
| Sort by clicking a heading              | `@lime-soda/grid/sort`           | [Sorting](./docs/sorting.md)            |
| Show only some of the rows              | `@lime-soda/grid/filter`         | [Filtering](./docs/filtering.md)        |
| Select rows                             | `@lime-soda/grid/selection`      | [Selection](./docs/selection.md)        |
| Select a group by selecting its heading | `@lime-soda/grid/selection/tree` | [Selection](./docs/selection.md#groups) |
| Show rows inside other rows             | `@lime-soda/grid/tree`           | [Tree data](./docs/tree.md)             |
| Edit cells                              | `@lime-soda/grid/edit`           | [Editing](./docs/editing.md)            |
| Copy rows, or export them as CSV        | `@lime-soda/grid/clipboard`      | [Copy and export](./docs/clipboard.md)  |
| Flash a cell when its value changes     | `@lime-soda/grid/cell-flash`     | [Cell flash](./docs/cell-flash.md)      |

The rest of the docs:

- [Columns](./docs/columns.md): what they hold, how they read, their widths, and drawing
  your own cells
- [Rows](./docs/rows.md): loading them, and updating them from a live feed
- [Layouts](./docs/layouts.md): sideways or down, and row heights
- [Modules](./docs/modules.md): adding, configuring and saving their state
- [Keyboard and accessibility](./docs/accessibility.md)
- [Theming](./docs/theming.md): every token and part
- [Writing a module](./docs/writing-a-module.md)
- [API](./docs/api.md): every option, column setting, method and event of the grid itself

## Browsers

Current versions of Chrome, Edge, Firefox and Safari.

## Licence

MIT
