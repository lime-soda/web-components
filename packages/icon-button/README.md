# @lime-soda/icon-button

`ls-icon-button` is a button that shows only an icon.

Use it for an action whose icon people already know, or where there is no room for text,
such as a toolbar. Otherwise use [`ls-button`](../button/), as words are easier to
understand.

## Install

```sh
npm install @lime-soda/icon-button @lime-soda/tokens lit
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/icon-button/define';
```

The stylesheet has the design tokens every component is made of. An application loads
it once. The theme is light until you [say otherwise](../../support/tokens/#light-and-dark).

`/define` registers the element. `@lime-soda/icon-button` alone has the class and registers
nothing, so import that to extend `IconButton`, or to call `defineIconButton()` when you
choose. A name that is already registered is left as it is.

## Example

```html
<ls-icon-button icon="arrow-up" aria-label="Move up"></ls-icon-button>
```

```ts
const up = document.querySelector('ls-icon-button')!;
up.addEventListener('click', () => console.log('up'));
```

It always needs an `aria-label` or `aria-labelledby`, because an icon says nothing to a
screen reader. Without one it warns in the console.

The icons are those of [`@lime-soda/icon`](../icon/). [To add one](../icon/#icons),
install that package and use its `registerIcons`.

## API

The class is exported as `IconButton`.

<!-- api element ls-icon-button -->

**Attributes and properties**

| Name       | Type                                               | Default   | Description                                                 |
| ---------- | -------------------------------------------------- | --------- | ----------------------------------------------------------- |
| `icon`     | `string`                                           | `''`      | Which icon to draw, by the name it is registered under.     |
| `size`     | `'sm' \| 'md' \| 'lg'`                             | `'md'`    | How big it is: as tall as the `ls-button` of the same size. |
| `variant`  | `'primary' \| 'secondary' \| 'outline' \| 'ghost'` | `'ghost'` | How much it stands out.                                     |
| `disabled` | `boolean`                                          | `false`   | Stops it being pressed, and dims it.                        |

**Parts**

| Part     | Description |
| -------- | ----------- |
| `button` | The button  |
| `icon`   | The `<svg>` |

<!-- /api -->

## Styling

Set any of these on the element, or on a class that you give it.

<!-- api tokens ls-icon-button -->

| Property                                    | Default                                                                                             | Description                                                                               |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `--icon-button-focus-width`                 | `var(--ls-size-border-width-medium)`                                                                | Thickness of the focus ring                                                               |
| `--icon-button-focus-style`                 | `var(--ls-size-border-style-solid)`                                                                 | Line style of the focus ring                                                              |
| `--icon-button-focus-offset`                | `var(--ls-size-border-width-medium)`                                                                | Gap between the edge and the focus ring                                                   |
| `--icon-button-focus-color`                 | `var(--ls-color-focus)`                                                                             | Focus ring colour                                                                         |
| `--icon-button-disabled-opacity`            | `0.5`                                                                                               | Opacity of a disabled icon button                                                         |
| `--icon-button-motion-transition`           | `var(--ls-motion-duration-normal) var(--ls-motion-easing-ease-in-out) 0ms`                          | Transition timing for state changes                                                       |
| `--icon-button-size-sm-typography`          | `var(--ls-typography-body-sm)`                                                                      | Sizes the small icon, which is as tall as a line of this text                             |
| `--icon-button-size-sm-padding`             | `var(--ls-spacing-component-xs)`                                                                    | Around the small icon, the same on every side                                             |
| `--icon-button-size-sm-radius`              | `var(--ls-radius-sm)`                                                                               | Corner radius of the small icon button                                                    |
| `--icon-button-size-md-typography`          | `var(--ls-typography-body-default)`                                                                 | Sizes the medium icon, which is as tall as a line of this text                            |
| `--icon-button-size-md-padding`             | `var(--ls-spacing-component-sm)`                                                                    | Around the medium icon, the same on every side                                            |
| `--icon-button-size-md-radius`              | `var(--ls-radius-md)`                                                                               | Corner radius of the medium icon button                                                   |
| `--icon-button-size-lg-typography`          | `var(--ls-typography-body-lg)`                                                                      | Sizes the large icon, which is as tall as a line of this text                             |
| `--icon-button-size-lg-padding`             | `var(--ls-spacing-component-md)`                                                                    | Around the large icon, the same on every side                                             |
| `--icon-button-size-lg-radius`              | `var(--ls-radius-md)`                                                                               | Corner radius of the large icon button                                                    |
| `--icon-button-icon-size`                   | `1lh`                                                                                               | Width and height of the icon. A line of text, so it is as tall as a text button beside it |
| `--icon-button-icon-stroke-width`           | `2`                                                                                                 | Thickness of the icon's lines, on the 16 by 16 grid it is drawn on                        |
| `--icon-button-primary-background`          | `var(--ls-color-background-primary)`                                                                | Primary icon button background color                                                      |
| `--icon-button-primary-background-hover`    | `var(--ls-color-background-primary-hover)`                                                          | Primary icon button hover background color                                                |
| `--icon-button-primary-background-active`   | `var(--ls-color-background-primary-active)`                                                         | Primary icon button active background color                                               |
| `--icon-button-primary-text`                | `var(--ls-color-text-on-primary)`                                                                   | Primary icon color                                                                        |
| `--icon-button-primary-border`              | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Primary icon button border. Transparent, but present, so every variant is the same size   |
| `--icon-button-secondary-background`        | `var(--ls-color-background-secondary)`                                                              | Secondary icon button background color                                                    |
| `--icon-button-secondary-background-hover`  | `var(--ls-color-background-secondary-hover)`                                                        | Secondary icon button hover background color                                              |
| `--icon-button-secondary-background-active` | `var(--ls-color-background-secondary-active)`                                                       | Secondary icon button active background color                                             |
| `--icon-button-secondary-text`              | `var(--ls-color-text-on-secondary)`                                                                 | Secondary icon color                                                                      |
| `--icon-button-secondary-border`            | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Secondary icon button border. Transparent, but present, so every variant is the same size |
| `--icon-button-outline-background`          | `rgba(0, 0, 0, 0)`                                                                                  | Outline icon button background color                                                      |
| `--icon-button-outline-background-hover`    | `var(--ls-color-background-muted)`                                                                  | Outline icon button hover background color                                                |
| `--icon-button-outline-background-active`   | `var(--ls-color-background-surface)`                                                                | Outline icon button active background color                                               |
| `--icon-button-outline-text`                | `var(--ls-color-text-primary)`                                                                      | Outline icon color                                                                        |
| `--icon-button-outline-border`              | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) var(--ls-color-border-default)` | Outline icon button border                                                                |
| `--icon-button-ghost-background`            | `rgba(0, 0, 0, 0)`                                                                                  | Ghost icon button background color                                                        |
| `--icon-button-ghost-background-hover`      | `var(--ls-color-background-muted)`                                                                  | Ghost icon button hover background color                                                  |
| `--icon-button-ghost-background-active`     | `var(--ls-color-background-surface)`                                                                | Ghost icon button active background color                                                 |
| `--icon-button-ghost-text`                  | `var(--ls-color-text-default)`                                                                      | Ghost icon color                                                                          |
| `--icon-button-ghost-border`                | `var(--ls-size-border-width-thin) var(--ls-size-border-style-solid) transparent`                    | Ghost icon button border. Transparent, but present, so every variant is the same size     |

<!-- /api -->
