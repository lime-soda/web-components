# @lime-soda/icon

`ls-icon` draws an icon by its name, in the colour of the text around it.

Use it beside text, or inside a control that has a name. It is always hidden from screen
readers, so never let an icon alone say something. For a button that is only an icon, use
[`ls-icon-button`](../icon-button/).

## Install

```sh
npm install @lime-soda/icon @lime-soda/tokens lit
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/icon/define';
```

The stylesheet has the design tokens every component is made of. An application loads
it once. The theme is light until you [say otherwise](../../support/tokens/#light-and-dark).

`/define` registers the element. `@lime-soda/icon` alone has the class and registers
nothing, so import that to extend `Icon`, or to call `defineIcon()` when you choose. A name
that is already registered is left as it is.

## Example

```html
<p><ls-icon name="check"></ls-icon> Order filled</p>
```

## Icons

It comes with the ones the other components use: `arrow-down`, `arrow-up`, `check`,
`chevron-right` and `minus`. Add your own:

```ts
import { registerIcons } from '@lime-soda/icon';
import { svg } from 'lit';

registerIcons({ close: svg`<path d="M4 4l8 8M12 4l-8 8" />` });
```

Register it before it is first drawn, as an icon on the page is not drawn again. An element
already in the HTML is drawn as soon as its component is imported, so put this in a file of its
own and import that file before the components.

Draw it on a 16 by 16 grid, as shapes and without the `<svg>` around them. Shapes are
outlined in the icon's colour. For a solid one, set `fill="currentColor"` on the shape.

An icon with a name that is already used replaces it, in every component that draws it.

`iconTemplate(name)` returns the `<svg>` alone, for a component that draws many.

## API

The class is exported as `Icon`.

<!-- api element ls-icon -->

**Attributes and properties**

| Name   | Type     | Default | Description                                                           |
| ------ | -------- | ------- | --------------------------------------------------------------------- |
| `name` | `string` | `''`    | Which icon to draw. A name nothing is registered under draws nothing. |

**Parts**

| Part   | Description |
| ------ | ----------- |
| `icon` | The `<svg>` |

<!-- /api -->

## Styling

Set any of these on the element, or on a class that you give it.

<!-- api tokens ls-icon -->

| Property              | Default                  | Description                                                      |
| --------------------- | ------------------------ | ---------------------------------------------------------------- |
| `--icon-size`         | `var(--ls-size-space-4)` | Width and height of the icon                                     |
| `--icon-color`        | `currentColor`           | Colour of the icon. The text around it, unless set               |
| `--icon-stroke-width` | `2`                      | Thickness of the lines, on the 16 by 16 grid an icon is drawn on |

<!-- /api -->
