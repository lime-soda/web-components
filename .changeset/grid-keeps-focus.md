---
'@lime-soda/grid': minor
---

The keyboard keeps working when the focused cell is not on the page:

- Focus stays in the grid when the focused row is scrolled away, sorted, filtered out or
  removed. It used to go to the page, and Tab could not always get back in.
- Ctrl-End goes to the last row, and Ctrl-Home to the first, whether or not they are drawn.
- Page Up and Page Down move by a screenful in the `stack` layout.
- Enter and Space on a heading sort by it, and on the heading of the checkboxes select every row.
- A grid with no rows can be tabbed into, at its headings.

`scrollToRow` works in the `stack` layout, for rows that are not drawn as well.

For a layout engine of your own, `LayoutResult` has an optional `list`: every row and where it
starts, for an engine whose instance holds only the rows near the viewport.
