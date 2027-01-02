# @lime-soda/button

## 0.4.2

### Patch Changes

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

### Patch Changes

- Updated dependencies [0c7973c]
- Updated dependencies [0c7973c]
- Updated dependencies [62ee05e]
- Updated dependencies [f809173]
  - @lime-soda/tokens@0.5.0

## 0.3.0

### Minor Changes

- da5580b: Add `disabled` to `ls-button`.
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

- 15b2f06: `focus()` on an `ls-button` focuses it. It did nothing before.
- 2667c83: New docs. Each package's README says when to use the component and lists its whole API and
  every token. The grid's are split by feature, in the package's `docs` folder.
- Updated dependencies [bddd651]
- Updated dependencies [bddd651]
- Updated dependencies [242caa6]
- Updated dependencies [bddd651]
- Updated dependencies [e8667a2]
- Updated dependencies [6044fb2]
  - @lime-soda/tokens@0.4.0

## 0.2.3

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

## 0.2.2

### Patch Changes

- Updated dependencies [23bc505]
  - @lime-soda/tokens@0.2.1

## 0.2.1

### Patch Changes

- 86b8b98: Stop publishing the `development` export condition.

  The workspace resolves its own packages through a `development` condition
  pointing at TypeScript source, so one package importing another gets source
  rather than a stale `dist`. That condition was being published, and `src` is not
  in `files` — so any consumer whose bundler sets `development`, which Vite does
  in dev, resolved to a file that was never shipped:

  ```
  Failed to resolve entry for package "@lime-soda/grid"
  ```

  `publishConfig.exports` now strips it at pack time. This affected every subpath
  of `@lime-soda/grid` and the entry point of `@lime-soda/button`.

## 0.2.0

### Minor Changes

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

- 553a975: Move to standard (TC39) decorators, and add a browser test suite.

  Reactive properties are now declared with the `accessor` keyword. This is a
  change to the published output, not just the source: `size` and `variant` are
  accessors rather than plain fields, so a subclass that overrode either as a
  field would now shadow the reactive one. The rendered markup, attributes and
  events are unchanged.

  The whole repository now uses one decorator dialect, so `@lime-soda/tsconfig`
  is the single base config and the grid no longer needs its own.

  The package also gains a `development` export condition, so Storybook and other
  workspace consumers resolve it to source and pick up a change without a build
  step, and a Chromium test suite that runs axe over every size and variant
  alongside focus and reactivity assertions.

  Fixed while migrating: `build-component` emitted at esbuild's default `esnext`
  target, which left `accessor` in the published JavaScript as syntax no bundler
  can parse. It now targets ES2022.

- 1f65a00: Close the last gaps between the two components' theming.

  The button's focus ring was two hard-coded widths and a colour borrowed from the
  primary variant; it is now `--button-focus-width`, `--button-focus-offset` and
  `--button-focus-color`, with the disabled opacity tokenised alongside. No
  literal values remain in either component's styles.

  The grid's nine control knobs — expander size, sort indicator and badge sizes,
  filter input width, padding and font size, instance border width and disabled
  opacity — were literals inlined as `var()` fallbacks, which made them the only
  part of its appearance the design system could not reach. They are design tokens
  now and part of the public `GridTheme`, which grows from 27 to 36 tokens. The
  test that keeps the schema and the design tokens in step covers them, so the
  exemption list they used to sit on is gone.

### Patch Changes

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

- 19d2eac: Give every variant the same border box, so an outline button is no longer 2px
  wider and taller than a filled one beside it in a toolbar.

  A button is intrinsically sized, so a border on the outline variant alone adds
  twice its width to the box. The filled and ghost variants now carry the same
  border with a transparent colour. Drawing it inside with an inset `box-shadow`
  would equalise the boxes too, but inset shadows are dropped in forced-colors
  mode where borders survive, and an outline button would lose its only visible
  boundary there.

  The button's browser tests now load the token stylesheet. Without it every
  `--theme-*` and `--size-*` reference was undefined, so the outline's border
  never applied and the component was measured — and checked with axe — unstyled.

- e50b72d: Build with `tsc` instead of the esbuild wrapper, so one pass emits both the
  JavaScript and the declarations. The published output is equivalent.
- Updated dependencies [004aa74]
- Updated dependencies [7f573d4]
- Updated dependencies [f603a80]
  - @lime-soda/tokens@0.2.0

## 0.1.0

### Minor Changes

- c5b035d: Initial release version

### Patch Changes

- Updated dependencies [c5b035d]
  - @lime-soda/tokens@0.1.0
