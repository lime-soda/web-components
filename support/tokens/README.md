# @lime-soda/tokens

Design tokens for the Lime Soda design system, built with
[Style Dictionary](https://styledictionary.com/).

## Setup

Load the root stylesheet once in an application. Component tokens refer to the
values in it, so without it components have no colours or sizes.

```ts
import '@lime-soda/tokens/variables.css';
```

## Three tiers

| Tier       | Source                | Example                            | Where it ends up              |
| ---------- | --------------------- | ---------------------------------- | ----------------------------- |
| Primitives | `definitions/`        | `--color-teal-600`                 | `variables.css`               |
| Semantic   | `theme/{light,dark}/` | `--theme-color-background-default` | `variables.css`               |
| Component  | `components/`         | `--button-variant-primary-border`  | One module for each component |

Each component has its own tokens, named after the parts, variants and states of
that component. Most are aliases, and an alias can point at either of the other
tiers.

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
        background: ${tokens.variant.primaryBackground};
        border: ${tokens.variant.primaryBorder};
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
  --button-variant-primary-background: rebeccapurple;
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
        "color": "{theme.color.border.default}",
        "width": "{size.borderWidth.thin}",
        "style": "{size.borderStyle.solid}"
      },
      "$description": "Outline of the card"
    },
    "header": {
      "text": {
        "$type": "color",
        "$value": "{theme.color.text.default}",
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
