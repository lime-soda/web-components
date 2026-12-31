# Keyboard and accessibility

Give every grid a name:

```ts
grid.gridOptions = { columns, ariaLabel: 'Soda prices' };
```

An `aria-label` on the element does the same. The option wins if there are both.

## In another language

`labels` has the words the grid draws or has read out. A module's own are under its key. Any
left out stay in English.

```ts
grid.gridOptions = {
  columns,
  modules: [new TreeModule<Quote>(), new SelectionModule<Quote>()],
  labels: {
    noRows: 'Aucune ligne',
    rows: (first, last) => `Lignes ${first} à ${last}`,
    notShown: (count) => `${count} lignes non affichées`,
  },
  tree: { getParentId, labels: { expand: 'Ouvrir', collapse: 'Fermer' } },
  selection: {
    labels: { select: 'Sélectionner', deselect: 'Désélectionner', column: 'Sélection' },
  },
};
```

<!-- api type GridLabels -->

| Name       | Type                                      | Description                                                           |
| ---------- | ----------------------------------------- | --------------------------------------------------------------------- |
| `noRows`   | `string`                                  | Shown when there are no rows. The `empty` slot replaces it.           |
| `rows`     | `(first: number, last: number) => string` | Read out for a block of rows, given the places of its first and last. |
| `notShown` | `(count: number) => string`               | Shown after the last block when `maxInstances` leaves rows out.       |

<!-- /api -->

## Keys

The keyboard is always on. The grid is one stop in the page's tab order until focus is in it.

| Key                   | Goes to                                                                |
| --------------------- | ---------------------------------------------------------------------- |
| Arrows                | The next cell. Up from the first row goes to the headings              |
| Home, End             | The start or end of the row                                            |
| Ctrl-Home, Ctrl-End   | The first or last row                                                  |
| Page Up, Page Down    | The block before or after in `flow`, or a screenful of rows in `stack` |
| Ctrl-Left, Ctrl-Right | The block before or after, in `flow`                                   |
| Tab, Shift-Tab        | The next or previous cell, and out of the grid at either end           |
| Escape                | Out of the cells                                                       |

The grid keeps its place when the focused row is scrolled away or moved by a sort, and goes
back to it at the next key. If the row is removed or filtered out, the one that took its place
has focus.

Cmd works in place of Ctrl on macOS. Modules add keys of their own, listed on their pages.

## Rows to skip

To have the arrows pass over some rows, such as headings:

```ts
const skipRow = ({ meta }: SkipRowParams<Quote>) => meta['hasChildren'] === true;

grid.gridOptions = { columns, keyboard: { skipRow } };
```

`SkipRowParams` is exported from `@lime-soda/grid`. Tab still reaches those rows, so that a
keyboard can.

<!-- api type KeyboardOptions -->

| Name            | Type                                                       | Description                                                                                                               |
| --------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `instanceJump?` | `boolean`                                                  | Ctrl/Cmd + Left/Right jumps a whole instance. On by default.                                                              |
| `skipRow?`      | `((params: SkipRowParams<TData>) => boolean) \| undefined` | Rows to pass over rather than land on — group headings, separators, or whatever else a particular grid treats as scenery. |

<!-- /api -->

## What screen readers are told

The grid is one `grid` of all its rows, however many blocks it is drawn in, or a `treegrid`
with the tree module. It says how many rows and columns there are, and each row and cell says
its place among them, though only those on screen are in the page. A repeated heading is hidden
from screen readers, as it has been read already. The mouse can use it like the first, and
focus goes to the first.

If you draw your own cells, anything shown as a colour or a shape needs text as well.
