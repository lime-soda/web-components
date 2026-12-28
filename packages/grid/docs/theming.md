# Theming

Every colour, size and border is a CSS custom property. Set the ones you want on the grid:

```css
ls-grid {
  --grid-row-height: 28px;
  --grid-cell-border: 1px dotted var(--ls-color-border-default);
  --grid-row-background-selected: rgb(59 130 246 / 18%);
}
```

Set them on the grid itself or on a class you give it. On an element around it they do
nothing, because the grid sets its own defaults.

The defaults are aliases of the [design tokens](https://www.npmjs.com/package/@lime-soda/tokens),
so changing one of those, such as `--ls-color-focus`, changes the grid along with everything
else. Light and dark follow `color-scheme`.

A border is one property with its width, style and colour. `--grid-header-border` is the line
between headings and `--grid-header-divider` the line under them.

## Tokens

<!-- api tokens ls-grid -->

| Property                                 | Default                                                                                               | Description                                                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `--grid-background`                      | `var(--ls-color-background-surface)`                                                                  | Behind the whole grid, including the gaps between instances                                                                                    |
| `--grid-font-family`                     | `var(--ls-font-family-sans)`                                                                          | Font stack for the whole grid                                                                                                                  |
| `--grid-font-size`                       | `var(--ls-font-size-sm)`                                                                              | Font size of cells                                                                                                                             |
| `--grid-cell-text`                       | `var(--ls-color-text-default)`                                                                        | Cell text                                                                                                                                      |
| `--grid-cell-padding`                    | `var(--ls-size-space-0) var(--ls-spacing-component-sm)`                                               | Space around a cell's content. The row's height stays as it is                                                                                 |
| `--grid-cell-border`                     | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) var(--ls-color-border-muted)`     | Lines between cells, to the right and below                                                                                                    |
| `--grid-cell-numeric-variant`            | `var(--ls-font-numeric-variant)`                                                                      | Figure settings for cells: tabular widths so a column of prices aligns, and a slashed zero so 0 and O are not confusable in an instrument code |
| `--grid-empty-text`                      | `var(--ls-color-text-muted)`                                                                          | Text shown when there are no rows                                                                                                              |
| `--grid-empty-padding`                   | `var(--ls-spacing-component-md)`                                                                      | Space around it                                                                                                                                |
| `--grid-not-shown-text`                  | `var(--ls-color-text-muted)`                                                                          | Text saying how many rows `maxInstances` leaves out                                                                                            |
| `--grid-not-shown-padding`               | `var(--ls-spacing-component-md)`                                                                      | Space around it                                                                                                                                |
| `--grid-row-height`                      | `var(--ls-size-space-6)`                                                                              | Height of a row, which also decides how many fit in an instance. The rowHeight option overrides it                                             |
| `--grid-row-background-hover`            | `var(--ls-color-background-muted)`                                                                    | Background of a hovered row                                                                                                                    |
| `--grid-row-background-selected`         | `var(--ls-color-accent-subtle)`                                                                       | Background of a selected row. The design system accent wash, so selection reads the same here as it does on any other control                  |
| `--grid-header-height`                   | `var(--ls-size-space-6)`                                                                              | Height of the headings. The headerHeight option overrides it                                                                                   |
| `--grid-header-background`               | `var(--ls-color-background-muted)`                                                                    | Background of the headings                                                                                                                     |
| `--grid-header-text`                     | `var(--ls-color-text-default)`                                                                        | Heading text                                                                                                                                   |
| `--grid-header-font-size`                | `var(--ls-font-size-xs)`                                                                              | Font size of the headings                                                                                                                      |
| `--grid-header-font-weight`              | `var(--ls-font-weight-medium)`                                                                        | Font weight of the headings                                                                                                                    |
| `--grid-header-padding`                  | `var(--ls-size-space-0) var(--ls-spacing-component-sm)`                                               | Space around a heading's content. The header's height stays as it is                                                                           |
| `--grid-header-gap`                      | `var(--ls-size-space-2)`                                                                              | Between a heading's label and the controls beside it                                                                                           |
| `--grid-header-label-gap`                | `var(--ls-size-space-1)`                                                                              | Between the parts of a heading's label                                                                                                         |
| `--grid-header-border`                   | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) var(--ls-color-border-muted)`     | Lines between headings                                                                                                                         |
| `--grid-header-divider`                  | `var(--ls-size-border-width-medium) var(--ls-size-border-style-solid) var(--ls-color-border-default)` | Line between the headings and the rows                                                                                                         |
| `--grid-instance-background`             | `var(--ls-color-background-default)`                                                                  | Background of an instance                                                                                                                      |
| `--grid-instance-placeholder-background` | `var(--ls-color-background-default)`                                                                  | Background of an instance that is offscreen                                                                                                    |
| `--grid-instance-border`                 | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) var(--ls-color-border-default)`   | Outline of an instance                                                                                                                         |
| `--grid-instance-radius`                 | `var(--ls-radius-sm)`                                                                                 | Corner radius of an instance                                                                                                                   |
| `--grid-instance-gap`                    | `var(--ls-spacing-component-md)`                                                                      | Space between instances in the flow layout. The instanceGap option overrides it                                                                |
| `--grid-focus-width`                     | `var(--ls-size-border-width-medium)`                                                                  | Thickness of the focus ring                                                                                                                    |
| `--grid-focus-style`                     | `var(--ls-size-border-style-solid)`                                                                   | Line style of the focus ring                                                                                                                   |
| `--grid-focus-offset`                    | `var(--ls-size-border-width-thin)`                                                                    | Gap between a control and its focus ring. A cell's ring is drawn inside it                                                                     |
| `--grid-focus-color`                     | `var(--ls-color-focus)`                                                                               | Colour of the focus ring                                                                                                                       |
| `--grid-focus-color-invalid`             | `var(--ls-color-text-error)`                                                                          | Colour of the ring around a cell whose new value was refused                                                                                   |
| `--grid-flash-up`                        | `color-mix(in srgb, var(--ls-color-background-success) 35%, transparent)`                             | Flash colour when a value rises, following the trading convention of green for up                                                              |
| `--grid-flash-down`                      | `color-mix(in srgb, var(--ls-color-background-error) 35%, transparent)`                               | Flash colour when a value falls                                                                                                                |
| `--grid-flash-neutral`                   | `color-mix(in srgb, var(--ls-color-text-muted) 35%, transparent)`                                     | Flash colour when the direction is unknown or disabled                                                                                         |
| `--grid-flash-duration`                  | `var(--ls-motion-duration-slower)`                                                                    | How long a flash lasts                                                                                                                         |
| `--grid-flash-easing`                    | `var(--ls-motion-easing-ease-out)`                                                                    | How a flash fades                                                                                                                              |
| `--grid-tree-indent`                     | `var(--ls-spacing-component-lg)`                                                                      | Indent for each level of a tree                                                                                                                |
| `--grid-expander-size`                   | `var(--ls-size-space-4)`                                                                              | Width of the button that expands a row                                                                                                         |
| `--grid-expander-icon-size`              | `var(--ls-size-space-3)`                                                                              | Size of its chevron                                                                                                                            |
| `--grid-expander-color`                  | `var(--ls-color-text-muted)`                                                                          | Colour of its chevron                                                                                                                          |
| `--grid-expander-transition`             | `var(--ls-motion-duration-fast) var(--ls-motion-easing-ease-out) 0ms`                                 | Timing of the turn as a row opens or closes                                                                                                    |
| `--grid-sort-color`                      | `var(--ls-color-text-muted)`                                                                          | Colour of the sort arrow                                                                                                                       |
| `--grid-sort-icon-size`                  | `var(--ls-size-space-3)`                                                                              | Size of the sort arrow                                                                                                                         |
| `--grid-sort-order-font-size`            | `var(--ls-font-size-xs)`                                                                              | Size of the number beside it, shown when more than one column is sorted                                                                        |
| `--grid-sort-gap`                        | `var(--ls-size-space-half)`                                                                           | Between the arrow and that number                                                                                                              |
| `--grid-checkbox-size`                   | `calc(var(--ls-size-space-3) + var(--ls-size-space-half))`                                            | Width and height of a checkbox                                                                                                                 |
| `--grid-checkbox-color`                  | `var(--ls-color-accent)`                                                                              | Colour of a ticked checkbox                                                                                                                    |
| `--grid-checkbox-disabled-opacity`       | `0.4`                                                                                                 | Opacity of the checkbox on a row that cannot be selected                                                                                       |

<!-- /api -->

## Parts

For anything a token does not cover:

```css
ls-grid::part(header-label) {
  text-transform: uppercase;
}
```

An instance is one block of rows. A module's part is there only when the module is.

<!-- api element ls-grid parts -->

| Part                 | Description                                                   |
| -------------------- | ------------------------------------------------------------- |
| `scroller`           | The scrolling viewport                                        |
| `empty`              | The message shown when there are no rows                      |
| `not-shown`          | How many rows `maxInstances` leaves out, after the last block |
| `instance`           | One instance: a block of rows filled to the viewport height   |
| `instance-header`    | The static column header, in the stacked layout only          |
| `instance-sticky`    | The pinned group heading band, in the stacked layout only     |
| `placeholder`        | Stands in for an instance that is scrolled out of view        |
| `instance-grid`      | An instance's grid container, which owns the column tracks    |
| `row`                | One row                                                       |
| `header-cell`        | One column heading                                            |
| `cell`               | One cell                                                      |
| `cell-content`       | A cell's content, inside its padding                          |
| `header-label`       | A column heading's text                                       |
| `header-slots`       | Where modules add header controls                             |
| `tree-expander`      | The expand/collapse control (tree module)                     |
| `sort-indicator`     | The sort direction arrow (sort module)                        |
| `selection-checkbox` | A selection checkbox (selection module)                       |
| `cell-editor`        | The input inside a cell being edited (edit module)            |

<!-- /api -->

## Icons

The grid draws `chevron-right`, `arrow-up` and `arrow-down` from `@lime-soda/icon`. Register
another under the same name to replace one:

```ts
import { registerIcons } from '@lime-soda/icon';
import { svg } from 'lit';

registerIcons({ 'arrow-up': svg`<path d="M3 10l5-5 5 5" />` });
```
