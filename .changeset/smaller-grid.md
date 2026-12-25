---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

Remove what a trading grid does not need, ahead of v1.

- **Filtering is a function.** Set `filter` in the grid's options or call
  `api.setFilter(fn)`. The filter model, its operators, the quick filter, both
  sets of filter boxes, `filterable`, `filterType` and the `filterInputWidth` and
  `filterFontSize` tokens are gone. The filter is no longer part of `getState()`.
- **`@lime-soda/grid/columns` is gone**, with resizing, moving and pinning. Set
  order and width with `api.setColumnDefs()`.
- **`@lime-soda/grid/range` is gone**, and with it pasting, filling down and
  copying a range. Editing a cell and copying rows are unchanged.
- **`enableScrollJacking` is gone**, as are the `transformColumns` and header band
  hooks.

Modules can now be configured by a key in the grid's options, through
`optionKey` and `configure`.
