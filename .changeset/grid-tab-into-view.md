---
'@lime-soda/grid': patch
---

Tab goes into the grid at a cell that is in view. After scrolling it could be one off to the
side, or above, and the grid scrolled back to it.

In Firefox, one press of Tab reaches a cell. The first used to stop at the scrolling area, where
the arrow keys did nothing.

The `stack` layout stays where the reader scrolled to while a feed changes the order of the
rows. It used to scroll after one of them.
