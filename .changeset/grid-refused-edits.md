---
'@lime-soda/grid': minor
'@lime-soda/input': minor
'@lime-soda/tokens': minor
---

Tell people when an edit is refused.

- After Enter or Tab, an editor whose value is refused stays open and is outlined, in
  `--grid-focus-color-invalid`. Before, it closed and the old value came back. Clicking
  somewhere else still closes it.
- `ls-grid-cell-edit-refused` says which cell, what the value was and why.
- `ls-grid-cell-edit-stopped` has `committed: false` when the value was refused.
- A cell editor of your own has an `invalid` property.
- `ls-input` passes `aria-invalid` on to its field.
