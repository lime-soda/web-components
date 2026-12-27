# @lime-soda/icon-button

A button that shows only an icon, for the Lime Soda design system.

## Installation

```bash
npm install @lime-soda/icon-button
```

## Usage

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/icon-button';
```

```html
<ls-icon-button icon="arrow-up" aria-label="Move up"></ls-icon-button>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

It always needs an `aria-label` or `aria-labelledby`, because an icon says nothing to
a screen reader. Without one it warns in the console.

The icons are those of [`@lime-soda/icon`](../icon/), and `registerIcons` from there
adds your own.

## API

| Name       | Type                                               | Default   | Description                                 |
| ---------- | -------------------------------------------------- | --------- | ------------------------------------------- |
| `icon`     | `string`                                           | `''`      | Which icon to draw                          |
| `variant`  | `'primary' \| 'secondary' \| 'outline' \| 'ghost'` | `'ghost'` | How much it stands out                      |
| `size`     | `'sm' \| 'md' \| 'lg'`                             | `'md'`    | As tall as the `ls-button` of the same size |
| `disabled` | `boolean`                                          | `false`   | Stops it being pressed                      |

Listen for `click`, as on any button.

## Styling

Every part of its appearance is an `--icon-button-*` custom property, set on the
element. The full list is in `custom-elements.json`. The button is `::part(button)` and
the `<svg>` is `::part(icon)`.
