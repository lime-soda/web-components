# @lime-soda/tokens

Design tokens for the Lime Soda design system, built with
[Style Dictionary](https://styledictionary.com/).

## Setup

```sh
npm install @lime-soda/tokens
```

Load the root stylesheet once in an application. Component tokens refer to the
values in it, so without it components have no colours or sizes.

```ts
import '@lime-soda/tokens/variables.css';
```

## Three tiers

| Tier       | Source                | Example                         | Where it ends up              |
| ---------- | --------------------- | ------------------------------- | ----------------------------- |
| Primitives | `definitions/`        | `--ls-color-teal-600`           | `variables.css`               |
| Semantic   | `theme/{light,dark}/` | `--ls-color-background-default` | `variables.css`               |
| Component  | `components/`         | `--button-primary-border`       | One module for each component |

Each component has its own tokens. Most are aliases, and an alias can point at
either of the other tiers.

## Names

| Tier                  | Pattern                                     | Example                               |
| --------------------- | ------------------------------------------- | ------------------------------------- |
| Primitives            | `ls`, group, step                           | `--ls-color-red-600`                  |
| Semantic colours      | `ls-color`, use, role or variation, state   | `--ls-color-background-primary-hover` |
| Other semantic tokens | `ls`, group, step                           | `--ls-spacing-component-md`           |
| Component             | component, part or variant, property, state | `--button-primary-background-hover`   |

The build adds `ls` to the first two tiers, which are set on `:root` beside an
application's own properties. Leave it out of the JSON, where a reference is the
path alone: `{color.background.primaryHover}`. A component's tokens go without
it, as they start with the component's name.

A token cannot also be a group, so a state is part of the last key:
`primaryHover` beside `primary`, not inside it.

## Light and dark

A semantic token whose value differs between `theme/light` and `theme/dark` is
written with `light-dark()`. It follows `color-scheme`, so set that on any
element to choose a mode:

```css
:root {
  color-scheme: light dark;
}
```

## Using tokens in a component

Each file in `components/` becomes a module. `props` declares the custom
properties on the host, and every token is exported as a `css` value.

```ts
import { LitElement, css } from 'lit';
import * as tokens from '@lime-soda/tokens/button';

class Button extends LitElement {
  static override styles = [
    tokens.props,
    css`
      button.primary {
        background: ${tokens.primary.background};
        border: ${tokens.primary.border};
      }
    `,
  ];
}
```

Use the exports and not the property names. Renaming or removing a token then
fails the build of any component that still uses it.

To restyle a component, set its properties on the element:

```css
ls-button {
  --button-primary-background: rebeccapurple;
}
```

## Adding a component's tokens

Add `components/<name>.json`, with everything under a key of the same name, and
build. Group the tokens by part:

```json
{
  "card": {
    "border": {
      "$type": "border",
      "$value": {
        "color": "{color.border.default}",
        "width": "{size.borderWidth.thin}",
        "style": "{size.borderStyle.solid}"
      },
      "$description": "Outline of the card"
    },
    "header": {
      "text": {
        "$type": "color",
        "$value": "{color.text.default}",
        "$description": "Header text"
      }
    }
  }
}
```

This gives `tokens.border` and `tokens.header.text`, from
`@lime-soda/tokens/card`. Descriptions appear in the component's
`custom-elements.json`.

## Development

```bash
pnpm --filter @lime-soda/tokens build
```
