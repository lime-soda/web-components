# Cell flash

Flashes a cell when its value changes: green when a number rises, red when it falls, and
grey for anything else.

```ts
import { CellFlashModule } from '@lime-soda/grid/cell-flash';

grid.gridOptions = {
  columns: [{ field: 'instrument', enableCellFlash: false }, { field: 'price' }],
  modules: [new CellFlashModule<Quote>()],
};
```

A cell flashes when its value differs, even if its formatter then writes the same text. One
that has just scrolled into view does not flash, even if it changed while it was away.

The colours and the length are tokens: `--grid-flash-up`, `--grid-flash-down`,
`--grid-flash-neutral`, `--grid-flash-duration` and `--grid-flash-easing`.

## Options

Set under `cellFlash` in the grid options, or with `setCellFlash`.

<!-- api type CellFlashModuleOptions modules/cell-flash -->

| Name            | Type                                                           | Description                                                                                                                              |
| --------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `directional?`  | `boolean`                                                      | Colour a rise green and a fall red, rather than flashing one colour. On by default: direction is the point of a flash on a trading desk. |
| `getDirection?` | `(next: unknown, previous: unknown) => FlashDirection \| null` | Decide the direction yourself, for values that are not numbers.                                                                          |

<!-- /api -->

`getDirection` returns `'up'`, `'down'`, `'neutral'`, or `null` for no flash.

## Column settings

<!-- api type ColumnDef modules/cell-flash -->

| Name               | Type      | Description                                                                     |
| ------------------ | --------- | ------------------------------------------------------------------------------- |
| `enableCellFlash?` | `boolean` | Set false to stop this column flashing. Useful when a renderer animates itself. |

<!-- /api -->

## Methods

<!-- api type GridApi modules/cell-flash -->

| Method                                                | Description                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------- |
| `getCellFlash(): Readonly<CellFlashModuleOptions>`    | The flash settings.                                             |
| `setCellFlash(options: CellFlashModuleOptions): void` | Replaces the settings, as `cellFlash` in the grid options does. |

<!-- /api -->
