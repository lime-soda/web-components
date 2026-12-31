# Filtering

The filter is a function that is given a row and says whether to show it. The grid has no
filter controls, so draw your own and set the function from them.

```ts
import { FilterModule } from '@lime-soda/grid/filter';

grid.gridOptions = { columns, modules: [new FilterModule<Quote>()] };

search.addEventListener('ls-input', () => {
  const text = search.value.trim().toLowerCase();
  grid.api.setFilter(text === '' ? null : (row) => row.instrument.toLowerCase().includes(text));
});
```

`null` shows every row. To start with a filter, set `filter` in the grid options:

```ts
grid.gridOptions = {
  columns,
  modules: [new FilterModule<Quote>()],
  filter: (row) => row.desk === 'limes',
};
```

When nothing matches, the grid [says so](./rows.md#when-there-are-none).

There is one filter. To filter by several things, test for all of them in one function.

Rows are tested again as they change. If the function reads something outside the row, and
that changes, set a new function or call `grid.api.refresh()`.

In a [tree](./tree.md), headings are tested like any other row. A row that passes keeps the
headings above it on screen, so return `false` for headings to show only those with a match. A
heading that passes does not bring its rows with it: test for their parent if they should stay.

The filter is not in `getState()`, because a function cannot be saved. Save the values it
was made from.

## Options

`filter` in the grid options is the function, or `null`.

## Methods

<!-- api type GridApi modules/filter -->

| Method                                              | Description                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| `getFilter(): RowFilter<TData> \| null`             | The filter, or null when every row is shown.                        |
| `setFilter(filter: RowFilter<TData> \| null): void` | Shows only the rows the test accepts, or every row when given null. |

<!-- /api -->

## Events

| Event                    | Sent when                   | `detail`     |
| ------------------------ | --------------------------- | ------------ |
| `ls-grid-filter-changed` | A filter was set or cleared | `{ active }` |
