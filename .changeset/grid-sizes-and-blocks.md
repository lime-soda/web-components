---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

The `flow` layout puts only the blocks near the view in the page. Each of the others used to be
an empty box there, so the more rows there were the longer the grid took to draw.

**Changed:** the heights of rows and headings and the space between blocks are set only by the
`rowHeight`, `headerHeight` and `instanceGap` options. The `--grid-row-height`,
`--grid-header-height` and `--grid-instance-gap` tokens are gone. So are
`--grid-instance-placeholder-background`, the `placeholder` part and the `InstanceVirtualizer`
export, as there are no empty boxes.

**Fixed:**

- `scrollToRow` in the `flow` layout goes to the row. It stopped 2px short for every block on the
  way, which for a row far along left it out of view.
- The border of a block is drawn over its edge, so it can be any width. A full block used to
  be 2px too tall, and its bottom border was cut off.
- The `stack` layout keeps showing the rows it is scrolled to when a setting changes.
- The `flow` layout works in a page that reads from right to left.
