# Getting started

Lime Soda is a set of web components for dense, data-heavy screens, such as those of a
trading desk. They are standard custom elements, so they work in plain HTML and in any
framework that can render one.

| Package                                              | What it is                                          |
| ---------------------------------------------------- | --------------------------------------------------- |
| [`@lime-soda/button`](../packages/button/)           | A button with a text label                          |
| [`@lime-soda/icon-button`](../packages/icon-button/) | A button that shows only an icon                    |
| [`@lime-soda/input`](../packages/input/)             | A field for text, a number, a date or a search      |
| [`@lime-soda/checkbox`](../packages/checkbox/)       | A checkbox                                          |
| [`@lime-soda/icon`](../packages/icon/)               | Icons, and a way to add your own                    |
| [`@lime-soda/grid`](../packages/grid/)               | A data grid that keeps up with a live feed          |
| [`@lime-soda/tokens`](../support/tokens/)            | The colours, sizes and type all of them are made of |

## Install

Install the components you need, with the tokens and [Lit](https://lit.dev), which they
are built on:

```sh
npm install @lime-soda/button @lime-soda/input @lime-soda/tokens lit
```

## Set up

Load the tokens stylesheet once, before anything else. Every component gets its colours
and sizes from it, and has none without it. Importing a component's `/define` registers
its element.

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/button/define';
import '@lime-soda/input/define';
```

Without `/define`, a package has the class and registers nothing. Use that for types, to
extend a component, or to register it yourself with `defineButton()`. Whatever registers a
name first keeps it, so your own version of an element is not replaced.

The grid is registered by its layout, `@lime-soda/grid/layouts`.

Say which modes the page supports. The components follow `color-scheme`:

```css
:root {
  color-scheme: light dark;
  background: var(--ls-color-background-default);
  color: var(--ls-color-text-default);
  font-family: var(--ls-font-family-sans);
}
```

Use `light` or `dark` alone to fix the mode, on the page or on any element.

To set it on an element other than `:root`, with Vite 8 or later, tell Vite which browsers
you build for. By default it rewrites the tokens' `light-dark()` for older ones, and what
it writes follows `:root` alone:

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  build: { cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'] },
});
```

## Use a component

```html
<label for="instrument">Instrument</label>
<ls-input id="instrument" name="instrument"></ls-input>
<ls-button id="save">Save</ls-button>
```

```ts
const input = document.querySelector('ls-input')!;
const save = document.querySelector('ls-button')!;

input.addEventListener('ls-input', () => {
  save.disabled = input.value === '';
});
save.addEventListener('click', () => console.log(input.value));
```

TypeScript knows each element by its tag name, so `querySelector('ls-input')` has the
right type once the package is imported. To find one by its id, name the class:
`querySelector<Input>('#instrument')`, with `import type { Input } from '@lime-soda/input'`.

## What they have in common

- **Names.** Name a field as you would a native one: with a `<label>`, or with
  `aria-label` or `aria-labelledby` where no text is shown.
- **Forms.** `ls-input` and `ls-checkbox` are submitted with the form they are in, under
  their `name`. `ls-button` submits it when its `type` is `submit`, and so does Enter in an
  `ls-input`.
- **Events.** A component's own events start with `ls-`. Those of the input and the
  checkbox do not bubble, so listen on the element itself.
- **Styling.** Each component has its own CSS custom properties, listed on its page. Set
  them on the element:

  ```css
  ls-button {
    --button-primary-background: rebeccapurple;
  }
  ```

- **Browsers.** Current versions of Chrome, Edge, Firefox and Safari.
