---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

Name the grid's tokens after the part they style, as the button's are, and make
CSS the one way to set them.

- **Tokens are grouped by part.** `--grid-border-subtle` is now
  `--grid-cell-border` and `--grid-header-border`, `--grid-selection-background`
  is `--grid-row-background-selected`, and so on. The README lists them all.
- **A border is a single token** holding its width, style and colour.
- **The size tokens work.** `--grid-row-height`, `--grid-header-height` and
  `--grid-instance-gap` had no effect. They now set the layout wherever
  `gridOptions` leaves the size unset, so rows and headings default to 24px
  instead of 32px and the gap between instances to 8px instead of 16px.
- **The `theme` option is gone**, with `GridTheme` and its helpers, as are the
  tree's `indentSize` and the cell flash's `duration`. Set the tokens in CSS.
- Properties the grid sets for itself start with `--_grid-`, so every `--grid-`
  property is a token you can set.

Each exported token is typed as the single CSS value it is, so it can be used
outside a stylesheet.
