# Rows

A row is an object of yours. The grid shows the values its columns ask for.

## Ids

Every row needs an id that is its own and does not change. The grid uses the row's `id`, a
string or a number. If yours is called something else, say where it is:

```ts
grid.gridOptions = { columns, getRowId: (row) => row.code };
```

In the api and in events an id is always a string.

## Loading them

Set `rowData`. Setting it again replaces every row.

```ts
grid.rowData = quotes;
```

## When there are none

The headings stay, with "No rows to show" under them: when `rowData` is empty, and when a
[filter](./filtering.md) matches nothing. Put your own message in the `empty` slot, with a
control if you like:

```html
<ls-grid>
  <p slot="empty">Nothing matches. <ls-button size="sm">Clear the filter</ls-button></p>
</ls-grid>
```

Until any rows have been given there is no message, as they may still be loading.

## Updating them

For a live feed, send only what changed:

```ts
grid.api.applyTransaction({
  add: [newQuote],
  update: [{ ...quote, price: 101.5 }],
  remove: ['LIME4'],
});
```

- **An update is the whole row**, not the fields that changed. It replaces the row that has
  the same id.
- **Make a new object for it.** The grid compares it with the old one to see what changed,
  so changing the old one in place shows nothing.
- An update for an id the grid does not have is ignored.
- Several transactions in a row are drawn together, so there is no need to batch them.

An update redraws only the cells of its row. It does not sort, filter or lay out again
unless a [filter](./filtering.md) or a [sort](./sorting.md) depends on what changed, which
is what makes a fast feed cheap.

## Only the rows in view

With more rows than the feed should send, follow those on screen.
`ls-grid-rows-in-view-changed` is sent when rows come into view or leave it, whether by
scrolling, sorting, filtering or a change of size:

```ts
grid.addEventListener('ls-grid-rows-in-view-changed', ({ detail }) => {
  feed.subscribe(detail.entered);
  feed.unsubscribe(detail.left);
});

feed.onPrice = (quote) => grid.api.applyTransaction({ update: [quote] });
```

<!-- api type RowsInViewChangedDetail -->

| Name      | Type                | Description                                |
| --------- | ------------------- | ------------------------------------------ |
| `rowIds`  | `readonly string[]` | Ids of all the rows in view now.           |
| `entered` | `readonly string[]` | Ids of those that were not in view before. |
| `left`    | `readonly string[]` | Ids of those that no longer are.           |

<!-- /api -->

Rows just outside the view are counted too, as they are drawn ready to be scrolled to. All of
them leave when the grid is hidden or taken out of the page, and enter again when it is back,
so a grid in a closed tab costs the feed nothing. A new price sends no event.

If rows may be in view before you listen, start with `grid.api.getRowIdsInView()`. A module can
listen in the same way, with [`context.listen`](./writing-a-module.md#following-the-mouse).

## Reading them

```ts
grid.api.getRow('LIME4'); // the row, or undefined
grid.api.getRowCount(); // all of them, shown or not
grid.api.scrollToRow('LIME4');
```

The grid may hold newer rows than the array you gave it, after a transaction or an
[edit](./editing.md). Read from the api, or keep your own copy up to date from the events.

## A transaction and its result

<!-- api type RowTransaction -->

| Name      | Type                | Description                                                                |
| --------- | ------------------- | -------------------------------------------------------------------------- |
| `add?`    | `readonly TData[]`  | Rows to add. One whose id is already there replaces that row.              |
| `update?` | `readonly TData[]`  | Rows to replace, each a whole new object. Ids not in the grid are ignored. |
| `remove?` | `readonly string[]` | Ids of rows to remove.                                                     |

<!-- /api -->

`applyTransaction` and `setRowData` return what they did, and `ls-grid-data-changed` has it
as `detail.result`:

<!-- api type TransactionResult -->

| Name            | Type                  | Description                                                                                                                                                                                                                                         |
| --------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `added`         | `readonly string[]`   | Ids of the rows added.                                                                                                                                                                                                                              |
| `updated`       | `readonly string[]`   | Ids of the rows replaced.                                                                                                                                                                                                                           |
| `removed`       | `readonly string[]`   | Ids of the rows removed.                                                                                                                                                                                                                            |
| `structural`    | `boolean`             | Whether rows were added, removed or all replaced, rather than only changed.                                                                                                                                                                         |
| `fieldsChanged` | `ReadonlySet<string>` | Data keys whose values changed across all updated rows, or `'*'` when a row's data was not a plain object. Projection stages match this against their declared dependencies so a price tick re-runs the sort only when price is an active sort key. |

<!-- /api -->
