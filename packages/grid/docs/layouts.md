# Layouts

| Layout               | Rows                                                      | Good for                    |
| -------------------- | --------------------------------------------------------- | --------------------------- |
| `flow` (the default) | Fill the height, then carry on in another block beside it | Wide screens, whole markets |
| `stack`              | Run down the page in one block, as in most grids          | Dialogs, narrow panels      |

```ts
import '@lime-soda/grid/layouts';

grid.gridOptions = { columns, layout: 'stack' };
```

To change it while the grid is on screen:

```ts
grid.gridOptions = { ...grid.gridOptions!, layout: 'flow' };
```

Both work with every module, and only the rows on screen are in the page.

## Which import

Each of these registers the element. Asking for a layout that was not imported throws.

| Import                    | Gives you                              |
| ------------------------- | -------------------------------------- |
| `@lime-soda/grid/layouts` | Both. Use this unless you are sure     |
| `@lime-soda/grid/flow`    | `flow`                                 |
| `@lime-soda/grid/stack`   | `stack`. Set `layout: 'stack'` as well |

One alone saves about 0.3 kB.

## Size

The grid takes the size of its element, so give it a height. To fill what is left of the window
under a toolbar:

```css
body {
  display: flex;
  flex-direction: column;
  height: 100vh;
  margin: 0;
}
ls-grid {
  flex: 1;
  min-height: 0; /* so that it can be smaller than its rows */
}
```

`height: 100%` works as well, if the element around it has a height.

In `flow`, a block is as wide as its columns' widths added up.

Rows and headings are 24px high. Change them with the `--grid-row-height` and
`--grid-header-height` tokens, or with `rowHeight` and `headerHeight` in the options for a
height that is worked out. `--grid-instance-gap` is the space between blocks.
