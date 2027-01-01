---
'@lime-soda/grid': patch
---

Scrolling the `stack` layout draws only the rows that come into view, and moving focus draws
only the cell it left and the one it went to. Both drew every cell on screen.
