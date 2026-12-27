# Sorting

```ts
import { SortModule } from '@lime-soda/grid/sort';

grid.gridOptions = {
  columns: [{ field: 'instrument', initialSort: 'asc' }, { field: 'price' }],
  modules: [new SortModule<Quote>()],
};
```

Clicking a heading sorts by it, then reverses it, then stops sorting. Shift-click adds a
column to the sort. Enter and Space do the same on a focused heading.

## From code

```ts
grid.api.setSortModel([
  { colId: 'sector', direction: 'asc' },
  { colId: 'price', direction: 'desc' },
]);
grid.api.clearSort();

grid.addEventListener('ls-grid-sort-changed', ({ detail }) => console.log(detail.model));
```

## On a live feed

Rows stay where they are while their values change. If they moved on every update, nobody
could read or click them. The order is worked out again when rows are added or removed, when
the sort changes, and when you ask:

```ts
grid.api.refreshSort();
```

For data that rarely changes, let rows move:

```ts
grid.gridOptions = { columns, modules, sort: { resortOnValueChange: true } };
```

## Order

Numbers, dates and booleans sort by value, and anything else as text, with numbers inside it
in number order. Empty values are always last. For another order, give the column a
`comparator`:

```ts
const rating: ColumnDef<Quote, string> = {
  field: 'rating',
  comparator: (a, b) => RATINGS.indexOf(a ?? '') - RATINGS.indexOf(b ?? ''),
};
```

## Options

Set under `sort` in the grid options, or with `setSort`.

<!-- api type SortModuleOptions modules/sort -->

| Name                   | Type                                 | Description                                                           |
| ---------------------- | ------------------------------------ | --------------------------------------------------------------------- |
| `multiSort?`           | `boolean`                            | Allow several columns at once, added with shift-click. On by default. |
| `cycle?`               | `readonly (SortDirection \| null)[]` | Directions cycled through on repeated activation.                     |
| `resortOnValueChange?` | `boolean`                            | Re-sort when a value in a sorted column changes. **Off by default.**  |

<!-- /api -->

## Column settings

<!-- api type ColumnDef modules/sort -->

| Name           | Type                                                                                             | Description                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `sortable?`    | `boolean`                                                                                        | Set false to make a column unsortable.                                                   |
| `comparator?`  | `( a: TValue \| undefined, b: TValue \| undefined, params: ComparatorParams<TData>, ) => number` | Orders two values, as `Array.prototype.sort` does. Defaults to one for the value's type. |
| `initialSort?` | `'asc' \| 'desc'`                                                                                | Sorts by this column to begin with.                                                      |

<!-- /api -->

## Methods

<!-- api type GridApi modules/sort -->

| Method                                                 | Description                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| `getSort(): Readonly<SortModuleOptions>`               | The sort settings.                                                |
| `setSort(options: SortModuleOptions): void`            | Replaces the settings, as `sort` in the grid options does.        |
| `getSortModel(): readonly SortModelEntry[]`            | The columns sorted by, first one first.                           |
| `setSortModel(model: readonly SortModelEntry[]): void` | Sorts by these columns, first one first.                          |
| `clearSort(): void`                                    | Goes back to the order the rows were given in.                    |
| `refreshSort(): void`                                  | Re-sorts against current values, leaving the sort model as it is. |

<!-- /api -->

## Events

| Event                  | Sent when        | `detail`    |
| ---------------------- | ---------------- | ----------- |
| `ls-grid-sort-changed` | The sort changed | `{ model }` |
