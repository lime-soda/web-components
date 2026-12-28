---
'@lime-soda/grid': minor
---

- Ctrl-C with no rows selected copies the focused cell, and no longer every row shown.
  `copyToClipboard()` still copies them all.
- `ls-grid-selection-changed` is sent when a selected row is removed. It is not sent for
  selecting what is selected already, and its `count` is always the length of `selected`.
- Clicking a row that cannot be selected, with `clickToSelect`, keeps the selection.
- An update that gives a row another parent moves it there, in the tree and for selecting groups.
- A row replaced through `add` is filtered and sorted as an updated one is.
- A cell that changed while it was scrolled away does not flash when it comes back, and every
  copy of a repeated heading flashes.
- Editing a value inside a list, such as `legs.0.price`, keeps the list a list.
