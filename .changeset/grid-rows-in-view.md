---
'@lime-soda/grid': minor
---

A price feed can follow only the rows in view.

**Added**

- `ls-grid-rows-in-view-changed` is sent when rows come into view or leave it, with their ids in
  `entered` and `left`. All of them leave when the grid is hidden or out of the page.
- `api.getRowIdsInView()` gives those in view now.
- The type `RowsInViewChangedDetail`.
