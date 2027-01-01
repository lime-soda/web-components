---
'@lime-soda/grid': patch
---

Going to a heading with the keyboard in the `stack` layout scrolls the rows with it. The
headings moved alone, and were then over the wrong columns.

A cell that is partly out of view is scrolled wholly into view when the keyboard goes to it.

A module can pin a heading with `position: sticky`, as it can a cell. "Writing a module" now
shows how to resize and pin columns.
