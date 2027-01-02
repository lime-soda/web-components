# @lime-soda/button

`ls-button` is a button with a text label. It works like a native `<button>`: it takes
focus, and Enter, Space and a click press it.

Use it for an action on the page. For a button that shows only an icon, use
[`ls-icon-button`](../icon-button/). To go to another page, use a link.

## Install

```sh
npm install @lime-soda/button @lime-soda/tokens lit
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/button/define';
```

The stylesheet has the design tokens every component is made of. An application loads
it once. The theme is light until you [say otherwise](../../support/tokens/#light-and-dark).

`/define` registers the element. `@lime-soda/button` alone has the class and registers
nothing, so import that to extend `Button`, or to call `defineButton()` when you choose. A
name that is already registered is left as it is.

## Example

```html
<ls-button id="save">Save</ls-button> <ls-button variant="secondary" size="sm">Cancel</ls-button>
```

```ts
const save = document.querySelector('ls-button')!;
save.addEventListener('click', () => console.log('saved'));
save.disabled = true;
```

Listen for `click`, as on any button. Its text is its name for screen readers.

Use one `primary` button for the main action, and the others for the rest.

## In a form

Set `type` to `submit` or `reset` for it to act on the form it is in. Unlike a native
button, it does neither until you do.

```html
<form>
  <label for="size">Size</label>
  <ls-input id="size" name="size" type="number"></ls-input>
  <ls-button type="submit" name="side" value="buy">Buy</ls-button>
  <ls-button type="submit" name="side" value="sell">Sell</ls-button>
</form>
```

The form is validated first, and a `click` listener that calls `preventDefault()` stops it.
Only the button that was pressed adds its `name` and `value` to the form's data. Read them
from there, as the submit event's `submitter` is `null`.

Enter in an [`ls-input`](../input/) presses the form's first submit button. Enter in a native
field does not find an `ls-button`.

## API

The class is exported as `Button`.

<!-- api element ls-button -->

**Attributes and properties**

| Name       | Type                                               | Default     | Description                                                                     |
| ---------- | -------------------------------------------------- | ----------- | ------------------------------------------------------------------------------- |
| `size`     | `'sm' \| 'md' \| 'lg'`                             | `'md'`      | How big it is.                                                                  |
| `variant`  | `'primary' \| 'secondary' \| 'outline' \| 'ghost'` | `'primary'` | How much it stands out.                                                         |
| `disabled` | `boolean`                                          | `false`     | Stops it being pressed, and dims it.                                            |
| `type`     | `'button' \| 'submit' \| 'reset'`                  | `'button'`  | What it does to the form it is in.                                              |
| `value`    | `string`                                           | `''`        | What the form submits under its `name` attribute, when this is what submits it. |

**Methods**

| Method    | Description                    |
| --------- | ------------------------------ |
| `click()` | Presses it, as a person would. |

**Slots**

| Slot    | Description           |
| ------- | --------------------- |
| default | What the button shows |

**Parts**

| Part     | Description |
| -------- | ----------- |
| `button` | The button  |

<!-- /api -->

## Styling

Set any of these on the element, or on a class that you give it:

```css
ls-button {
  --button-primary-background: rebeccapurple;
}
```

<!-- api tokens ls-button -->

| Property                               | Default                                                                                             | Description                                                                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--button-focus-width`                 | `var(--ls-size-border-width-medium)`                                                                | Thickness of the focus ring                                                                                                                                               |
| `--button-focus-style`                 | `var(--ls-size-border-style-solid)`                                                                 | Line style of the focus ring                                                                                                                                              |
| `--button-focus-offset`                | `var(--ls-size-border-width-medium)`                                                                | Gap between the button edge and the focus ring                                                                                                                            |
| `--button-focus-color`                 | `var(--ls-color-focus)`                                                                             | Focus ring colour                                                                                                                                                         |
| `--button-disabled-opacity`            | `0.5`                                                                                               | Opacity of a disabled button                                                                                                                                              |
| `--button-motion-transition`           | `var(--ls-motion-duration-normal) var(--ls-motion-easing-ease-in-out) 0ms`                          | Transition timing for button state changes                                                                                                                                |
| `--button-size-sm-typography`          | `var(--ls-typography-body-sm)`                                                                      | Typography for small button                                                                                                                                               |
| `--button-size-sm-padding`             | `var(--ls-spacing-component-xs) var(--ls-spacing-component-sm)`                                     | Padding for small button                                                                                                                                                  |
| `--button-size-sm-radius`              | `var(--ls-radius-sm)`                                                                               | Border radius for small button                                                                                                                                            |
| `--button-size-md-typography`          | `var(--ls-typography-body-default)`                                                                 | Typography for medium button                                                                                                                                              |
| `--button-size-md-padding`             | `var(--ls-spacing-component-sm) var(--ls-spacing-component-md)`                                     | Padding for medium button                                                                                                                                                 |
| `--button-size-md-radius`              | `var(--ls-radius-md)`                                                                               | Border radius for medium button                                                                                                                                           |
| `--button-size-lg-typography`          | `var(--ls-typography-body-lg)`                                                                      | Typography for large button                                                                                                                                               |
| `--button-size-lg-padding`             | `var(--ls-spacing-component-md) var(--ls-spacing-component-lg)`                                     | Padding for large button                                                                                                                                                  |
| `--button-size-lg-radius`              | `var(--ls-radius-md)`                                                                               | Border radius for large button                                                                                                                                            |
| `--button-primary-background`          | `var(--ls-color-background-primary)`                                                                | Primary button background color                                                                                                                                           |
| `--button-primary-background-hover`    | `var(--ls-color-background-primary-hover)`                                                          | Primary button hover background color                                                                                                                                     |
| `--button-primary-background-active`   | `var(--ls-color-background-primary-active)`                                                         | Primary button active background color                                                                                                                                    |
| `--button-primary-text`                | `var(--ls-color-text-on-primary)`                                                                   | Primary button text color                                                                                                                                                 |
| `--button-primary-border`              | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Primary button border. Transparent, but present: a button is intrinsically sized, so a border on the outline variant alone would make it wider and taller than the rest   |
| `--button-secondary-background`        | `var(--ls-color-background-secondary)`                                                              | Secondary button background color                                                                                                                                         |
| `--button-secondary-background-hover`  | `var(--ls-color-background-secondary-hover)`                                                        | Secondary button hover background color                                                                                                                                   |
| `--button-secondary-background-active` | `var(--ls-color-background-secondary-active)`                                                       | Secondary button active background color                                                                                                                                  |
| `--button-secondary-text`              | `var(--ls-color-text-on-secondary)`                                                                 | Secondary button text color                                                                                                                                               |
| `--button-secondary-border`            | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Secondary button border. Transparent, but present: a button is intrinsically sized, so a border on the outline variant alone would make it wider and taller than the rest |
| `--button-outline-background`          | `rgba(0, 0, 0, 0)`                                                                                  | Outline button background color                                                                                                                                           |
| `--button-outline-background-hover`    | `var(--ls-color-background-muted)`                                                                  | Outline button hover background color                                                                                                                                     |
| `--button-outline-background-active`   | `var(--ls-color-background-surface)`                                                                | Outline button active background color                                                                                                                                    |
| `--button-outline-text`                | `var(--ls-color-text-primary)`                                                                      | Outline button text color                                                                                                                                                 |
| `--button-outline-border`              | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) var(--ls-color-border-default)` | Outline button border                                                                                                                                                     |
| `--button-ghost-background`            | `rgba(0, 0, 0, 0)`                                                                                  | Ghost button background color                                                                                                                                             |
| `--button-ghost-background-hover`      | `var(--ls-color-background-muted)`                                                                  | Ghost button hover background color                                                                                                                                       |
| `--button-ghost-background-active`     | `var(--ls-color-background-surface)`                                                                | Ghost button active background color                                                                                                                                      |
| `--button-ghost-text`                  | `var(--ls-color-text-default)`                                                                      | Ghost button text color                                                                                                                                                   |
| `--button-ghost-border`                | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Ghost button border. Transparent, but present: a button is intrinsically sized, so a border on the outline variant alone would make it wider and taller than the rest     |

<!-- /api -->
