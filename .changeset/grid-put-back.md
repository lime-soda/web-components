---
'@lime-soda/grid': minor
---

Keep working after being taken out of the page and put back, and draw when the options come late.

- A grid that is put back has the rows, the settings, the scroll position and the `api` it had.
  Before, it was empty for good.
- A module's `init` is called again when the grid is put back, after the `destroy` that is
  called when it is taken out.
- Rows set before `gridOptions` are no longer lost, and a grid that was in the page before it had
  `gridOptions` is no longer blank.
