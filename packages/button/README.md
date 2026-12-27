# @lime-soda/button

A customizable button web component for the Lime Soda design system.

## Installation

```bash
npm install @lime-soda/button
```

## Usage

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/button';
```

```html
<ls-button>Save</ls-button> <ls-button variant="secondary" size="sm">Cancel</ls-button>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

The class is exported as `Button`, for typing a reference to the element:

```ts
import type { Button } from '@lime-soda/button';

const button = document.querySelector<Button>('ls-button')!;
button.variant = 'outline';
```

## API

### Attributes and properties

| Name       | Type                                               | Default     |
| ---------- | -------------------------------------------------- | ----------- |
| `variant`  | `'primary' \| 'secondary' \| 'outline' \| 'ghost'` | `'primary'` |
| `size`     | `'sm' \| 'md' \| 'lg'`                             | `'md'`      |
| `disabled` | `boolean`                                          | `false`     |

Its text is its name. For a button with only an icon, use
[`ls-icon-button`](../icon-button/).

### CSS Parts

| Part     | Description                 |
| -------- | --------------------------- |
| `button` | The internal button element |

## Styling

Every part of the button's appearance is a `--button-*` custom property, set on
the element itself. The full list is in `custom-elements.json`.

```css
ls-button {
  --button-variant-primary-background: rebeccapurple;
}

ls-button::part(button) {
  text-transform: uppercase;
}
```
