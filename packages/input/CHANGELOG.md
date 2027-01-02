# @lime-soda/input

## 0.4.2

### Patch Changes

- ee86189: The outline of an input is as strong as muted text, where it was too faint to see on a light
  page. Set `--input-border-color` to change it back.
- Updated dependencies [ee86189]
- Updated dependencies [ee86189]
  - @lime-soda/tokens@0.5.2

## 0.4.1

### Patch Changes

- Updated dependencies [6f2539c]
  - @lime-soda/tokens@0.5.1

## 0.4.0

### Minor Changes

- cf9271f: **Breaking:** importing the package no longer registers its element. Import `/define` for that:

  ```diff
  -import '@lime-soda/button';
  +import '@lime-soda/button/define';
  ```

  The main entry has the class, and a function such as `defineButton()` to register it when you
  choose. A name that is already registered is left as it is, so two copies of a package on one
  page no longer throw.

- e7d99ea: Submit a form from `ls-button` and `ls-input`.

  - `ls-button` has a `type`: `button`, the default, `submit` or `reset`. One that submits adds
    its `name` and `value` to the form's data. A `<fieldset disabled>` disables it.
  - Enter in an `ls-input` presses the form's first submit button, or submits a form that has
    no other field. Before, it did nothing. Prevent the `keydown` to keep it that way.
  - `click()` on an `ls-button` presses the button inside, so it does nothing while disabled.
  - The space inside `ls-button`, which showed beside text and did nothing when clicked, is gone.

- 0c7973c: Tell people when an edit is refused.

  - After Enter or Tab, an editor whose value is refused stays open and is outlined, in
    `--grid-focus-color-invalid`. Before, it closed and the old value came back. Clicking
    somewhere else still closes it.
  - `ls-grid-cell-edit-refused` says which cell, what the value was and why.
  - `ls-grid-cell-edit-stopped` has `committed: false` when the value was refused.
  - A cell editor of your own has an `invalid` property.
  - `ls-input` passes `aria-invalid` on to its field.

### Patch Changes

- 0aed9f2: The examples in the docs trade soda.
- Updated dependencies [0c7973c]
- Updated dependencies [0c7973c]
- Updated dependencies [62ee05e]
- Updated dependencies [f809173]
  - @lime-soda/tokens@0.5.0

## 0.3.0

### Minor Changes

- c1172b5: Name `ls-input` and use it in a form as you would a native input.

  - **Breaking:** `label` is gone. Use a `<label>`, `aria-label` or `aria-labelledby`.
  - It is submitted under its `name`, goes back to its `value` attribute on a reset, and
    is disabled by a `<fieldset disabled>`.
  - Text it cannot read, such as a lone minus in a number, stops a form being submitted.
  - `focus()` now puts the caret in the field.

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

- 2667c83: `addEventListener` knows the components' own events, so `event.detail` has its type:

  ```ts
  grid.addEventListener('ls-grid-selection-changed', ({ detail }) => detail.selected);
  ```

  A grid module's events are known once the module is imported. `ls-grid-layout-changed`,
  `LayoutChangedDetail` and `GRID_EVENTS.LAYOUT_CHANGED` are gone: the event was never sent.

### Patch Changes

- 2667c83: New docs. Each package's README says when to use the component and lists its whole API and
  every token. The grid's are split by feature, in the package's `docs` folder.
- Updated dependencies [bddd651]
- Updated dependencies [bddd651]
- Updated dependencies [242caa6]
- Updated dependencies [bddd651]
- Updated dependencies [e8667a2]
- Updated dependencies [6044fb2]
  - @lime-soda/tokens@0.4.0

## 0.2.0

### Minor Changes

- 6fe49f2: Add `number` and `date` types, a `validity` getter, and `typeOver(text)`, which
  replaces the text as typing would.

### Patch Changes

- 82a19fc: Correct the button's README, which described a `color` attribute and an
  `LsButton` class that do not exist, and add one for the input.
- 93bdbb4: Give the grid's cells and headings one `padding` token each, as the button and
  input have, in place of a horizontal one: `--grid-cell-padding` and
  `--grid-header-padding`.

  Add tokens for the values that were still fixed: the easing of the grid's flash,
  the line style of the focus ring on every component, and the line style of the
  input's border. The defaults look the same as before.

- Updated dependencies [93bdbb4]
- Updated dependencies [232a0c1]
- Updated dependencies [0e09175]
  - @lime-soda/tokens@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [23bc505]
  - @lime-soda/tokens@0.2.1

## 0.1.0

### Minor Changes

- 0ff050b: Add `@lime-soda/input`: `ls-input`, a single-line text input.

  Deliberately thin — it draws a box, holds a value and says what it is, and
  leaves keys alone, because what a key means belongs to whoever places it. A cell
  editor wants Enter, Tab and Escape; a filter box wants the grid never to see
  them.

  Everything visual comes from `--input-*` and the field is exposed as
  `::part(field)`, which is how a host places it under its own rules. The grid's
  cell editors do exactly that: they drop the border, the radius and the focus
  ring and re-point the padding to the cell's, so the input fills a cell without
  knowing a grid exists. Its column filters keep the input's own appearance.

  The grid's private text field is gone, and with it `--grid-filter-padding` —
  the input owns its padding now.
