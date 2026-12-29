---
'@lime-soda/grid': minor
---

The grid exports what an application, a module or a cell renderer needs, and keeps its internals
to itself.

**Changed**

- A module is given `context.store` and `context.rows` in place of `context.pipeline`: the rows
  the grid was given, and the rows it shows. `context.focus` reads and moves focus, and no more.
- `CellRendererElement` has `row`, as modules are given it, and a new `getModule()`, which draws
  the renderer again when a module changes. `grid` and `contextColumn` are gone: use `api` and
  `column`.
- `controller` on `ls-grid` is no longer in the types. Use `grid.api`.

**Removed**

- From `@lime-soda/grid`: `GridController`, `GridPipeline`, `ModuleRegistry`, `RowProjector`,
  `RowStore`, `FocusController`, `resolveColumns`, `PHASE_ORDER`, `GRID_EVENTS`, `GridInstance`,
  `GridRow`, `GridCell`, `GridHeaderCell`, `ELEMENTS`, `defineElements`, the four contexts and
  `RowContextValue`, and the types `LayoutEngine`, `ViewportMetrics` and
  `ColumnResolutionOptions`. Import a layout, such as `@lime-soda/grid/flow`, to register the
  elements.
- From the modules: `TreeIndex`, `TreeIndexOptions`, `FlatMembership`, `GridSelectionCheckbox`,
  `compareValues`, `EDIT_EVENTS`, and the text, number, date and boolean editor classes.
