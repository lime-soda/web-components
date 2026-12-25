---
'@lime-soda/tokens': minor
'@lime-soda/button': patch
'@lime-soda/input': patch
'@lime-soda/grid': patch
---

Give the grid's cells and headings one `padding` token each, as the button and
input have, in place of a horizontal one: `--grid-cell-padding` and
`--grid-header-padding`.

Add tokens for the values that were still fixed: the easing of the grid's flash,
the line style of the focus ring on every component, and the line style of the
input's border. The defaults look the same as before.
