---
'@lime-soda/grid': minor
'@lime-soda/tokens': minor
---

Draw selection with `ls-checkbox`, and the expander and sort arrows with `ls-icon`,
so they match the rest of the design system and look the same in every browser.

- **Tokens:** add `--grid-checkbox-size`. `--grid-expander-font-size` is now
  `--grid-expander-icon-size`, and `--grid-sort-font-size` is now
  `--grid-sort-icon-size`.
- **Fixed:** `--grid-checkbox-color`, `--grid-checkbox-disabled-opacity` and the
  focus ring's tokens now reach the checkbox in each row. Only the one in the
  heading used them.
- `::part(selection-checkbox)` is now the `ls-checkbox`, not a native input.
- Replace an icon everywhere with `registerIcons` from `@lime-soda/icon`.
