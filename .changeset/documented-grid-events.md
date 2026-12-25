---
'@lime-soda/grid': patch
---

Document the edit, cell range and column events in the custom elements manifest,
and remove an event called `type` that never existed. The README now covers
editing, cell ranges, pasting, filling down and the floating filter row.

The error for a layout that was not imported now recommends
`@lime-soda/grid/layouts` rather than the root entry, which registers nothing.
