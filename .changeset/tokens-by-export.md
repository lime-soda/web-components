---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

Add `separatorWidth`, `headerSeparatorWidth`, `focusOffset` and `treeExpanderDuration` grid tokens for
values that were fixed in the styles. Custom properties the grid sets for itself
now start with `--_grid-`, so every `--grid-` property is a token you can set.

Each exported token is typed as the single CSS value it is, so it can be used
outside a stylesheet.
