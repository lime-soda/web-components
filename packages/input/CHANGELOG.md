# @lime-soda/input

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
