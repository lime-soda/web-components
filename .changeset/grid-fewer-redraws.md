---
'@lime-soda/grid': patch
---

Only the cells that changed are drawn again when a price moves a row. Every cell on screen was,
as each of them had read something that the new layout might have changed.

The same goes for elements made with `SignalWatcher`: one that reads a `computed` is drawn again
only when its answer is different.
