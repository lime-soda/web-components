---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

- The grid's words can be put in another language, with `labels` in the grid options, and under
  `tree` and `selection` for those modules.
- When `maxInstances` leaves rows out, the grid says how many after the last block. Style it with
  `::part(not-shown)`, `--grid-not-shown-text` and `--grid-not-shown-padding`.
- `ls-grid-copy-failed` is sent when the clipboard refuses a copy.
- An `aria-label` on the element is kept.
- Shift-clicking a sorted heading turns it round where it is among the sorted columns, and no
  longer moves it to the end.
- What a module puts on a heading is taken off when it no longer applies, so a column that stops
  being sortable stops saying that it is.
- Blocks in the `flow` layout close up when the checkbox column is hidden.
- Sorting text is about ten times faster.
