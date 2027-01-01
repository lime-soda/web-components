# Columns

A column says which value to show and how. They are shown in the order they are given.

```ts
import type { ColumnDef } from '@lime-soda/grid';

const columns: ColumnDef<Quote>[] = [
  { field: 'instrument', width: 200 },
  { field: 'price', headerName: 'Px', valueType: 'number' },
  { field: 'quote.bid.size', headerName: 'Bid size', valueType: 'number' },
];

grid.gridOptions = { columns };
```

`field` is a property of the row, or a path to one inside it. The heading is the field's
name written as words, unless `headerName` says otherwise.

To add, remove, reorder or resize columns, give the grid the new list:

```ts
grid.api.setColumnDefs(columns.filter((column) => column.field !== 'price'));
```

For the reader to resize or pin them, [add a module](./writing-a-module.md#resizing-and-pinning-columns).

## What a column holds

`valueType` sets which edge the values sit against, how they read, and which editor they
get.

| `valueType`          | Aligned | Reads as                                                              |
| -------------------- | ------- | --------------------------------------------------------------------- |
| `text` (the default) | left    | the value as it is                                                    |
| `number`             | right   | with separators, in the reader's locale                               |
| `date`               | left    | a date in the reader's locale, from a `Date`, a timestamp or a string |
| `boolean`            | centre  | Yes or No                                                             |

`align` changes the edge alone. An `undefined` or `null` value shows nothing.

## Formatting a value

`valueFormatter` returns the text to show. It is also what is copied and exported. Sorting
and flashing use the value itself.

```ts
{
  field: 'price',
  valueType: 'number',
  valueFormatter: ({ value }) => (typeof value === 'number' ? value.toFixed(3) : ''),
}
```

It is called for empty cells as well, so return `''` for those. The heading rows of a
[tree](./tree.md) are the usual case.

## Working a value out

`valueGetter` is for a column that is not simply a field. Give it a `colId`, as it has no
field to be named after. It can return `undefined` for a row that has no such value.

```ts
{
  colId: 'spread',
  headerName: 'Spread',
  valueType: 'number',
  valueGetter: ({ data }) => data.offer - data.bid,
}
```

## Typing a column's value

By default `value` is `unknown`. Name its type to use it without a cast, and put the
columns in a `ColumnDefs`, which allows a mixture:

```ts
import type { ColumnDef, ColumnDefs } from '@lime-soda/grid';

const price: ColumnDef<Quote, number> = {
  field: 'price',
  valueType: 'number',
  valueFormatter: ({ value }) => value?.toFixed(3) ?? '',
};

const columns: ColumnDefs<Quote> = [{ field: 'instrument' }, price];
```

## Widths

- `width` fixes it, in pixels.
- `flex` takes a share of the space left over. It works in the `stack` layout. In `flow`
  every block is as wide as its columns, so there is no space left over and the column is
  120px wide.
- With neither, a column has a `flex` of 1.
- `minWidth` is the least it can be.

Give every column a `width` in the `flow` layout.

## Settings shared by columns

`defaultColDef` applies to every column, and a column's own settings win. To share some
between a few, spread them:

```ts
const money = { valueType: 'number', width: 90 } as const;

grid.gridOptions = {
  defaultColDef: { minWidth: 60 },
  columns: [{ field: 'instrument' }, { ...money, field: 'bid' }, { ...money, field: 'offer' }],
};
```

## Drawing your own cell

For something simple, return a Lit template:

```ts
import { html } from 'lit';

{
  field: 'status',
  cellRenderer: ({ value }) => html`<strong>${value}</strong>`,
}
```

For something with its own styles or state, name a custom element that extends
`CellRendererElement`. It reads its cell from `this.value`, `this.data`, `this.column` and
`this.params`, and draws again when its row changes. `this.row.meta` is what modules say of the
row, such as its `depth` in a tree, and `this.getModule(id)` is a module, which draws the element
again when it changes.

```ts
import { css, html } from 'lit';
import { CellRendererElement } from '@lime-soda/grid';

class DepthBar extends CellRendererElement<Quote, number> {
  static override styles = css`
    :host {
      display: block;
      width: 100%;
    }
    meter {
      width: 100%;
    }
  `;

  override render() {
    return html`<meter max=${this.params['max'] as number} .value=${this.value ?? 0}></meter>`;
  }
}
customElements.define('depth-bar', DepthBar);
```

```ts
{ field: 'size', cellRenderer: 'depth-bar', cellRendererParams: { max: 10_000 } }
```

A cell drawn by an element has no padding at its sides, so the element has the whole cell.

## A cell across several columns

`colSpan` is how many columns a cell covers, from its own to the right. A heading row often
wants this:

```ts
{ field: 'instrument', colSpan: ({ data }) => (data.isGroup ? 3 : 1) }
```

The cells it covers are not drawn and cannot be reached with the keyboard, so do not put
values in them.

## Every setting

A module adds more, listed on its own page.

<!-- api type ColumnDef -->

| Name                  | Type                                                             | Description                                                                      |
| --------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `colId?`              | `string`                                                         | Names the column in the api and in events. Defaults to `field`.                  |
| `field?`              | `string`                                                         | Property name, or a dot path such as `quote.bid.price`.                          |
| `headerName?`         | `string`                                                         | The heading. Defaults to `field`, written as words.                              |
| `width?`              | `number`                                                         | Fixed width in px. Mutually exclusive with `flex`; `width` wins if both are set. |
| `minWidth?`           | `number`                                                         | Lower bound. Applies to a fixed width, and to a flexible column's track.         |
| `flex?`               | `number`                                                         | Share of the leftover space, as a CSS `fr`.                                      |
| `valueType?`          | `'text' \| 'number' \| 'date' \| 'boolean'`                      | What the column holds. Defaults to `text`, which changes nothing.                |
| `align?`              | `'start' \| 'center' \| 'end'`                                   | Which edge the content sits against, overriding the value type's choice.         |
| `valueGetter?`        | `(params: CellValueContext<TData>) => TValue`                    | Works the value out, for a column that is not simply a field.                    |
| `valueFormatter?`     | `(params: CellFormatContext<TData, TValue>) => string`           | The value as text. Sorting and flashing still use the value.                     |
| `cellRenderer?`       | `string \| CellRendererFn<TData, TValue>`                        | A custom element tag name, or a function returning a Lit template.               |
| `cellRendererParams?` | `Record<string, unknown>`                                        | Passed to the renderer element as its `params`.                                  |
| `colSpan?`            | `number \| ((context: ColSpanContext<TData, TValue>) => number)` | How many columns this cell covers, from this one rightwards.                     |

<!-- /api -->

`valueGetter` is given `{ data, node, column }`. `valueFormatter` and a `cellRenderer`
function are given those and `value`, and `colSpan` is also given `row`.
