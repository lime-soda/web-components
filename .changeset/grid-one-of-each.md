---
'@lime-soda/grid': minor
---

- What a `colSpan` function is given is the type `ColSpanContext`, which is now exported. It was
  called `CellContext`, as is the different type that a module is given.
- The classes `ls-grid-sortable` and `ls-grid-tree-cell` and the attribute `data-ls-grid-depth`,
  which styled nothing, are gone from headings and cells.
- `treeSelection` reads the hierarchy as `tree` does, and `getParentId` in `tree` is given the
  row's id as well as its data.
