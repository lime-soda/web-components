---
'@lime-soda/tokens': minor
'@lime-soda/button': minor
'@lime-soda/grid': minor
'@lime-soda/input': minor
---

**Breaking:** rename the design tokens to one convention. Only the names change: every
value is the same.

Everything set on `:root` now starts with `--ls-`, so it cannot clash with an
application's own properties, and a colour is named by its use and then its role.
Load `variables.css` from this release of `@lime-soda/tokens`, or components have no
colours or sizes.

| Before                                                                     | After                                                             |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `--color-*` `--size-*` `--font-*` `--motion-*`                             | `--ls-color-*` `--ls-size-*` `--ls-font-*` `--ls-motion-*`        |
| `--theme-color-background-{default,surface,muted}`                         | `--ls-color-background-*`                                         |
| `--theme-color-text-{default,muted,inverse}`                               | `--ls-color-text-*`                                               |
| `--theme-color-border-*`                                                   | `--ls-color-border-*`                                             |
| `--theme-color-accent` `--theme-color-accent-subtle` `--theme-color-focus` | `--ls-color-accent` `--ls-color-accent-subtle` `--ls-color-focus` |
| `--theme-spacing-*` `--theme-radius-*` `--theme-typography-*`              | `--ls-spacing-*` `--ls-radius-*` `--ls-typography-*`              |
| `--theme-color-<role>-background`                                          | `--ls-color-background-<role>`                                    |
| `--theme-color-<role>-background-hover`                                    | `--ls-color-background-<role>-hover`                              |
| `--theme-color-<role>-background-active`                                   | `--ls-color-background-<role>-active`                             |
| `--theme-color-<role>-background-subtle`                                   | `--ls-color-background-<role>-subtle`                             |
| `--theme-color-<role>-text`                                                | `--ls-color-text-<role>`                                          |
| `--theme-color-<role>-text-on-background`                                  | `--ls-color-text-on-<role>`                                       |
| `--button-size-<size>-border-radius`                                       | `--button-size-<size>-radius`                                     |
| `--button-variant-<variant>-*`                                             | `--button-<variant>-*`                                            |

`<role>` is `primary`, `secondary`, `success`, `warning`, `error` or `info`, and
`<variant>` is `primary`, `secondary`, `outline` or `ghost`.

To rename them in a stylesheet, run these in order. The last also matches properties of
your own that start the same way, so check what it changes.

```bash
sed -E -i.bak \
  -e 's/--theme-color-(primary|secondary|success|warning|error|info)-text-on-background/--ls-color-text-on-\1/g' \
  -e 's/--theme-color-(primary|secondary|success|warning|error|info)-(background|text)/--ls-color-\2-\1/g' \
  -e 's/--theme-/--ls-/g' \
  -e 's/--button-variant-/--button-/g' \
  -e 's/(--button-size-(sm|md|lg))-border-radius/\1-radius/g' \
  -e 's/(^|[^A-Za-z0-9_-])--(color|size|font|motion)-/\1--ls-\2-/g' \
  styles.css
```

In JavaScript, the token object loses its `theme` level (`tokens.theme.color.text` is
`tokens.color.text`), and the button's exports lose `variant`
(`tokens.variant.primaryBackground` is `tokens.primary.background`) and shorten
`borderRadius` (`tokens.size.smBorderRadius` is `tokens.size.smRadius`).
