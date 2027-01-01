---
'@lime-soda/grid': minor
---

An application or a module can tell which cell an event of the mouse is from.

**Added**

- `api.getCellFromEvent(event)` gives the cell, with its row, column, value and element, for any
  event the browser sends. `api.getColumnFromEvent(event)` works on headings as well.
- `context.listen(type, listener)`, for a module to listen on the grid until it is destroyed.
- The type `EventCell`.

**Changed**

- `onActivate` is gone from what `rowDecorator` returns. Use `context.listen('click', …)`.
