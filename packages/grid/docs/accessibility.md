# Keyboard and accessibility

Give every grid a name:

```ts
grid.gridOptions = { columns, ariaLabel: 'Gilt prices' };
```

## Keys

The keyboard is always on. The grid is one stop in the page's tab order until focus is in it.

| Key                                       | Goes to                                                      |
| ----------------------------------------- | ------------------------------------------------------------ |
| Arrows                                    | The next cell. Up from the first row goes to the headings    |
| Home, End                                 | The start or end of the row                                  |
| Ctrl-Home, Ctrl-End                       | The start or end of the block                                |
| Page Up, Page Down, Ctrl-Left, Ctrl-Right | The block before or after                                    |
| Tab, Shift-Tab                            | The next or previous cell, and out of the grid at either end |
| Escape                                    | Out of the cells                                             |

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
from screen readers, as it has been read already.

If you draw your own cells, anything shown as a colour or a shape needs text as well.
