---
'@lime-soda/grid': minor
---

Build the keyboard into the grid and Shift-click into selection, and remove named
column types.

- **`KeyboardModule` is gone, and its keys always work**: arrows, Home, End, Page
  Up, Page Down, jumps with Ctrl or Cmd, Tab and Escape. Set `instanceJump` and
  `skipRow` with `keyboard` in the grid's options or `api.setKeyboard()`.
  `KeyboardOptions` and `SkipRowParams` are exported from `@lime-soda/grid`.
- **`RowRangeModule` is gone, and Shift-click always selects a span** in `multi`
  mode. The hooks behind it (`RangeHandler`, `provideSelectionRange()`,
  `getAnchor()`, `clickSelects` and `selectionMode`) are gone with it.
- **`columnTypes` and a column's `type` are gone.** Spread a shared object into
  the columns that need it: `{ ...money, field: 'price' }`.

Remove both modules from `modules`, and their imports: `@lime-soda/grid/keyboard`
and `@lime-soda/grid/selection/row-range` no longer exist.
