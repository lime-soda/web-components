# @lime-soda/icon

Icons for the Lime Soda design system.

## Installation

```bash
npm install @lime-soda/icon
```

## Usage

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/icon';
```

```html
<ls-icon name="check"></ls-icon>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

An icon is hidden from assistive technology, because most sit beside text that
says the same thing. Give one that stands alone a `label`.

## Icons

`arrow-down`, `arrow-up`, `check`, `chevron-right` and `minus`: the ones the other
components use. Add your own, or replace one of these by using its name:

```ts
import { registerIcons } from '@lime-soda/icon';
import { svg } from 'lit';

registerIcons({ close: svg`<path d="M4 4l8 8M12 4l-8 8" />` });
```

Draw it on a 16 by 16 grid. Shapes are outlined in the icon's colour. For a solid
one, set `fill="currentColor"` on the shape. Register icons before they are first
drawn.

`iconTemplate(name)` returns the `<svg>` alone, for a component that draws many.

## API

| Name    | Type     | Default | Description                                               |
| ------- | -------- | ------- | --------------------------------------------------------- |
| `name`  | `string` | `''`    | Which icon to draw. A name it does not know draws nothing |
| `label` | `string` | `''`    | What the icon means, when nothing beside it says so       |

## Styling

`--icon-size`, `--icon-color` and `--icon-stroke-width`. The colour is that of the
text around it, unless set. The `<svg>` is `::part(icon)`.
