# @lime-soda/tokens

## 0.5.2

### Patch Changes

- ee86189: The outline of an input is as strong as muted text, where it was too faint to see on a light
  page. Set `--input-border-color` to change it back.
- ee86189: `--ls-font-family-mono` is the system's own code font, in place of Courier New.

## 0.5.1

### Patch Changes

- 6f2539c: - The theme has its colours in an application built with Vite that does not set `color-scheme`.
  Before, every colour that differs between light and dark was missing from a production build.
  The stylesheet now sets `color-scheme: light` on `:root`, which any rule of yours replaces.
  - Installing the tokens no longer installs Style Dictionary, which only builds them.

## 0.5.0

### Minor Changes

- 0c7973c: Keep the headings when there are no rows to show, with a message under them.

  It says "No rows to show" when `rowData` is empty or a filter matches nothing. Put your own in
  the `empty` slot. It has the `--grid-empty-text` and `--grid-empty-padding` tokens and an
  `empty` part. `api.getLayout()` now has one instance, with no rows, where it had none.

- 0c7973c: Tell people when an edit is refused.

  - After Enter or Tab, an editor whose value is refused stays open and is outlined, in
    `--grid-focus-color-invalid`. Before, it closed and the old value came back. Clicking
    somewhere else still closes it.
  - `ls-grid-cell-edit-refused` says which cell, what the value was and why.
  - `ls-grid-cell-edit-stopped` has `committed: false` when the value was refused.
  - A cell editor of your own has an `invalid` property.
  - `ls-input` passes `aria-invalid` on to its field.

- 62ee05e: The `flow` layout puts only the blocks near the view in the page. Each of the others used to be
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

- f809173: - The grid's words can be put in another language, with `labels` in the grid options, and under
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

## 0.4.0

### Minor Changes

- bddd651: Draw selection with `ls-checkbox`, and the expander and sort arrows with `ls-icon`,
  so they match the rest of the design system and look the same in every browser.

  - **Tokens:** add `--grid-checkbox-size`. `--grid-expander-font-size` is now
    `--grid-expander-icon-size`, and `--grid-sort-font-size` is now
    `--grid-sort-icon-size`.
  - **Fixed:** `--grid-checkbox-color`, `--grid-checkbox-disabled-opacity` and the
    focus ring's tokens now reach the checkbox in each row. Only the one in the
    heading used them.
  - `::part(selection-checkbox)` is now the `ls-checkbox`, not a native input.
  - Replace an icon everywhere with `registerIcons` from `@lime-soda/icon`.

- bddd651: Add `ls-checkbox`: ticked, partly ticked and disabled states, styled with
  `--checkbox-*`. `ls-change` can be cancelled by a host that holds the state itself. A `<label>`,
  `aria-label` or `aria-labelledby` names it, and a form submits it under its `name`.
- 242caa6: Add `ls-icon-button`, a button that shows only an icon, in the sizes and variants of
  `ls-button`. It needs an `aria-label`, and warns in the console without one.
- bddd651: Add `ls-icon`, with the five icons the other components use. `registerIcons` adds your
  own or replaces one of these.
- 6044fb2: **Breaking:** rename the design tokens to one convention. Only the names change: every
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

### Patch Changes

- e8667a2: Update dependencies: `signal-polyfill` 0.2.3 in the grid, and `glob` 15 and
  `style-dictionary` 5.8 in the tokens.

## 0.3.0

### Minor Changes

- 93bdbb4: Give the grid's cells and headings one `padding` token each, as the button and
  input have, in place of a horizontal one: `--grid-cell-padding` and
  `--grid-header-padding`.

  Add tokens for the values that were still fixed: the easing of the grid's flash,
  the line style of the focus ring on every component, and the line style of the
  input's border. The defaults look the same as before.

- 232a0c1: Remove what a trading grid does not need, ahead of v1.

  - **Filtering is a function.** Set `filter` in the grid's options or call
    `api.setFilter(fn)`. The filter model, its operators, the quick filter, both
    sets of filter boxes, `filterable`, `filterType` and the `filterInputWidth` and
    `filterFontSize` tokens are gone. The filter is no longer part of `getState()`.
  - **`@lime-soda/grid/columns` is gone**, with resizing, moving and pinning. Set
    order and width with `api.setColumnDefs()`.
  - **`@lime-soda/grid/range` is gone**, and with it pasting, filling down and
    copying a range. Editing a cell and copying rows are unchanged.
  - **The strip under the headings is gone**, with `provideHeaderBandHeight`,
    `renderHeaderBand` and the `header-band-cell` part. A module can still add
    controls to a heading with `headerSlot`.
  - **`enableScrollJacking` is gone.**

  A module, built in or your own, can now be configured by a key in the grid's
  options, through `optionKey` and `configure`.

- 0e09175: Name the grid's tokens after the part they style, as the button's are, and make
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

## 0.2.1

### Patch Changes

- 23bc505: Update runtime dependencies: style-dictionary 5.7 and glob 14 in the tokens,
  debug 4.4 in the manifest plugin, and the MCP SDK 1.32, zod 4.6, glob 14 and
  dotenv 18 in the MCP server.

## 0.2.0

### Minor Changes

- 004aa74: Give selection a single accent at the theme level.

  `theme.color.accent` is the colour of a control in its selected state, and
  `theme.color.accentSubtle` the wash behind a selected row. Both follow the
  primary by default, so retargeting selection across every component is one
  value rather than a hunt.

  The token stylesheet also sets `accent-color` on `:root`. That is the one thing
  a custom property cannot do on its own — nothing else paints the tick inside a
  native checkbox or the thumb of a range — so an application's own form controls
  now match the components without wiring anything up per control.

  The grid picks both up. Its checkbox was borrowing `--grid-focus`, which meant a
  ticked box was the focus-ring colour: a ring says "the keyboard is here" and an
  accent says "this is on", and they should not be the same statement. Its
  selected-row wash was mixed from the info blue and is now the accent, at 12% in
  light and 22% in dark — one figure does not read in both. Text over a selected
  row clears AA either way, at 16.8:1 and 14.0:1.

- 7f573d4: Make the focus ring its own semantic token, and the same colour in both
  components.

  `theme.color.focus` is blue — `color.blue.600` in light, `400` in dark. It stays
  deliberately apart from the accent: an accent says "this is selected" and a ring
  says "the keyboard is here", and a keyboard user needs to tell those apart on
  the same row.

  It also stops both components borrowing a semantic that means something else.
  The grid reached through `theme.color.info`, so restyling an informational
  banner would have moved every focus ring; the button reached through the primary
  and so had a teal ring where the grid had a blue one. Both now point at the same
  token.

  The ring clears the WCAG 2.2 non-text threshold of 3:1 everywhere it lands:
  5.17:1 on the page, 4.95:1 on a raised surface and 4.37:1 on a selected row in
  light mode, and 7.83 / 6.97 / 5.74 in dark.

- f603a80: Repoint the base theme at trading interfaces.

  The palette was a bright green and a bright pink — opinionated, and hard to sit
  in front of all day next to coloured market data. The primary is now a muted
  teal and the secondary a warm taupe, with a neutral grey ramp in place of the
  blue-tinted one, so the chrome stays out of the way of the data on top of it.

  Every foreground and background pairing in the semantic tier now clears WCAG AA
  in both modes, the tightest at 5.48:1. The old white-on-green was 2.27:1. Part
  of the fix is that the accent label inverts between modes — white on the darker
  light-mode teal, near-black on the lighter dark-mode one — because white on a
  light accent cannot pass. The button's Storybook accessibility check is back to
  failing the build rather than merely reporting.

  Everything is a step denser, which is the point of a trading surface: 13px body
  text where it was 16px, component spacing from 2px to 16px where it was 4px to
  32px, and tighter corner radii.

  Breaking: `color.green` and `color.pink` no longer exist, and every `theme.*`
  value has moved. Anything referencing the primitives by name needs updating;
  anything referencing the semantic tier keeps working and simply looks different.

## 0.1.0

### Minor Changes

- c5b035d: Initial release version
