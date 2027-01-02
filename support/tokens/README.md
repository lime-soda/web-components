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

## Tokens for your own styles

Use these for the parts of an application that are not a component. They are the semantic
tier, so colours follow light and dark.

```css
.panel {
  padding: var(--ls-spacing-component-lg);
  color: var(--ls-color-text-default);
  background: var(--ls-color-background-surface);
  border-radius: var(--ls-radius-md);
  font: var(--ls-typography-body-default);
}
```

Put text on a coloured background in the colour made for it: `--ls-color-text-on-primary` on
`--ls-color-background-primary`.

### Colours

<!-- api theme color -->

| Property                                 | Use                                                                                          |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `--ls-color-background-default`          | Page background                                                                              |
| `--ls-color-background-surface`          | Raised surface                                                                               |
| `--ls-color-background-muted`            | Muted fill, such as a hovered row                                                            |
| `--ls-color-background-primary`          | The main colour, behind a main action                                                        |
| `--ls-color-background-primary-hover`    | The same, on hover                                                                           |
| `--ls-color-background-primary-active`   | The same, while pressed                                                                      |
| `--ls-color-background-primary-subtle`   | A light wash of it                                                                           |
| `--ls-color-background-secondary`        | The second colour, behind a lesser action                                                    |
| `--ls-color-background-secondary-hover`  | The same, on hover                                                                           |
| `--ls-color-background-secondary-active` | The same, while pressed                                                                      |
| `--ls-color-background-secondary-subtle` | A light wash of it                                                                           |
| `--ls-color-background-success`          | Behind something that went well                                                              |
| `--ls-color-background-success-hover`    | The same, on hover                                                                           |
| `--ls-color-background-success-subtle`   | A light wash behind something that went well                                                 |
| `--ls-color-background-warning`          | Behind something to be careful of                                                            |
| `--ls-color-background-warning-hover`    | The same, on hover                                                                           |
| `--ls-color-background-warning-subtle`   | A light wash behind something to be careful of                                               |
| `--ls-color-background-error`            | Behind something that went wrong                                                             |
| `--ls-color-background-error-hover`      | The same, on hover                                                                           |
| `--ls-color-background-error-subtle`     | A light wash behind something that went wrong                                                |
| `--ls-color-background-info`             | Behind something worth knowing                                                               |
| `--ls-color-background-info-hover`       | The same, on hover                                                                           |
| `--ls-color-background-info-subtle`      | A light wash behind something worth knowing                                                  |
| `--ls-color-text-default`                | Body text                                                                                    |
| `--ls-color-text-muted`                  | Secondary text; clears AA in both modes                                                      |
| `--ls-color-text-inverse`                | Text on an inverted surface                                                                  |
| `--ls-color-text-primary`                | Text in the main colour, on a plain background                                               |
| `--ls-color-text-on-primary`             | Text on the primary background                                                               |
| `--ls-color-text-secondary`              | Text in the second colour, on a plain background                                             |
| `--ls-color-text-on-secondary`           | Text on the secondary background                                                             |
| `--ls-color-text-success`                | Text about something that went well, on a plain background                                   |
| `--ls-color-text-warning`                | Text about something to be careful of, on a plain background                                 |
| `--ls-color-text-error`                  | Text about something that went wrong, on a plain background                                  |
| `--ls-color-text-info`                   | Text about something worth knowing, on a plain background                                    |
| `--ls-color-border-default`              | Lines and outlines                                                                           |
| `--ls-color-border-muted`                | A fainter line                                                                               |
| `--ls-color-border-strong`               | A stronger line                                                                              |
| `--ls-color-accent`                      | Colour of a control in its selected state — a ticked checkbox, a chosen radio, a range thumb |
| `--ls-color-accent-subtle`               | Wash behind a selected row or option                                                         |
| `--ls-color-focus`                       | Focus ring                                                                                   |

<!-- /api -->

### Spacing

<!-- api theme spacing -->

| Property                    | Value  | Use                           |
| --------------------------- | ------ | ----------------------------- |
| `--ls-spacing-component-xs` | `2px`  | Extra small component spacing |
| `--ls-spacing-component-sm` | `4px`  | Small component spacing       |
| `--ls-spacing-component-md` | `8px`  | Medium component spacing      |
| `--ls-spacing-component-lg` | `12px` | Large component spacing       |
| `--ls-spacing-component-xl` | `16px` | Extra large component spacing |
| `--ls-spacing-layout-xs`    | `8px`  | Extra small layout spacing    |
| `--ls-spacing-layout-sm`    | `12px` | Small layout spacing          |
| `--ls-spacing-layout-md`    | `16px` | Medium layout spacing         |
| `--ls-spacing-layout-lg`    | `24px` | Large layout spacing          |
| `--ls-spacing-layout-xl`    | `32px` | Extra large layout spacing    |

<!-- /api -->

### Corners

<!-- api theme radius -->

| Property           | Value    | Use                       |
| ------------------ | -------- | ------------------------- |
| `--ls-radius-xs`   | `0px`    | Extra small border radius |
| `--ls-radius-sm`   | `2px`    | Small border radius       |
| `--ls-radius-md`   | `4px`    | Medium border radius      |
| `--ls-radius-lg`   | `8px`    | Large border radius       |
| `--ls-radius-full` | `9999px` | Fully rounded             |

<!-- /api -->

### Type

Each is a value for `font`.

<!-- api theme typography -->

| Property                       | Use                 |
| ------------------------------ | ------------------- |
| `--ls-typography-heading-xl`   | Extra large heading |
| `--ls-typography-heading-lg`   | Large heading       |
| `--ls-typography-heading-md`   | Medium heading      |
| `--ls-typography-heading-sm`   | Small heading       |
| `--ls-typography-body-lg`      | Large body text     |
| `--ls-typography-body-default` | Default body text   |
| `--ls-typography-body-sm`      | Small body text     |
| `--ls-typography-caption`      | Caption text        |
| `--ls-typography-code`         | Code text           |

<!-- /api -->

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

The theme is light until a page says which modes it supports. To follow the reader's own
setting:

```css
:root {
  color-scheme: light dark;
  color: var(--ls-color-text-default);
  background: var(--ls-color-background-default);
  font-family: var(--ls-font-family-sans);
}
```

Use `light` or `dark` alone to fix the mode. Set it in a stylesheet, as the stylesheet of the
tokens wins over a `<meta name="color-scheme">`.

### One part of a page

`color-scheme` works on any element, so a dark panel can sit in a light page. With Vite 8 or
later, say which browsers you build for, or only `:root` works. By default Vite rewrites
`light-dark()`, which the theme is written with, for browsers that do not have it.

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  build: { cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'] },
});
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
