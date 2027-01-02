# Lime Soda Web Components

Web components for dense, data-heavy screens, such as those of a trading desk. They are
standard custom elements, built with [Lit](https://lit.dev) and TypeScript, so they work in
plain HTML and in any framework that can render one.

The palette is a muted teal and taupe that stays out of the way of coloured data. Type and
spacing are a step smaller than usual, and figures line up in columns. Every pairing of
colours clears WCAG AA, in light and in dark.

The packages are free to use. The repository does not take issues or pull requests at the
moment.

## Packages

| Package                                             | What it is                                          |
| --------------------------------------------------- | --------------------------------------------------- |
| [`@lime-soda/grid`](./packages/grid/)               | A data grid that keeps up with a live feed          |
| [`@lime-soda/button`](./packages/button/)           | A button with a text label                          |
| [`@lime-soda/icon-button`](./packages/icon-button/) | A button that shows only an icon                    |
| [`@lime-soda/input`](./packages/input/)             | A field for text, a number, a date or a search      |
| [`@lime-soda/checkbox`](./packages/checkbox/)       | A checkbox                                          |
| [`@lime-soda/icon`](./packages/icon/)               | Icons, and a way to add your own                    |
| [`@lime-soda/tokens`](./support/tokens/)            | The colours, sizes and type all of them are made of |

## Use them in an application

Install the components you need, with the tokens and Lit:

```sh
npm install @lime-soda/button @lime-soda/input @lime-soda/tokens lit
```

Load the stylesheet of the tokens once. Every component gets its colours and sizes from it.
Importing a component's `/define` registers its element.

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/button/define';
import '@lime-soda/input/define';
```

Say which modes the page supports, and use the theme for the page itself:

```css
:root {
  color-scheme: light dark;
  color: var(--ls-color-text-default);
  background: var(--ls-color-background-default);
  font-family: var(--ls-font-family-sans);
}
```

Then use the elements:

```html
<label for="drink">Drink</label>
<ls-input id="drink" name="drink"></ls-input>
<ls-button id="save">Save</ls-button>
```

What they have in common:

- **Names.** Name a field as you would a native one: with a `<label>`, or with `aria-label` or
  `aria-labelledby` where no text is shown.
- **Forms.** `ls-input` and `ls-checkbox` are submitted with the form they are in, under their
  `name`. `ls-button` submits it when its `type` is `submit`.
- **Events.** A component's own events start with `ls-`.
- **Styling.** Each component has its own CSS custom properties, listed on its page. Set them
  on the element.
- **Types.** TypeScript knows each element by its tag name, once its package is imported.
- **Browsers.** Current versions of Chrome, Edge, Firefox and Safari.

## Work on them

You need Node.js 24 or later, and pnpm. The version of pnpm is in `package.json`, and pnpm
switches to it by itself.

```sh
pnpm install
pnpm build
pnpm test:browsers   # the browsers the tests use, once per machine
pnpm dev:storybook   # http://localhost:6006
pnpm dev:docs        # http://localhost:4000
```

| Command                 | Does                                                      |
| ----------------------- | --------------------------------------------------------- |
| `pnpm build`            | Builds everything                                         |
| `pnpm check`            | Formatting, lint and types. `check:fix` fixes what it can |
| `pnpm test`             | Every test. `test:node` and `test:browser` run one half   |
| `pnpm bench`            | The performance budgets                                   |
| `pnpm size`             | The download size budgets, after a build                  |
| `pnpm docs:api`         | Fills in the API tables in the docs, after a build        |
| `pnpm create-component` | Makes a new component, with its tokens, tests and README  |
| `pnpm changeset`        | Describes a change for the release notes                  |

Merging to `main` opens a pull request with the next versions, and merging that publishes them.

| Folder                                                                      | Has                                                  |
| --------------------------------------------------------------------------- | ---------------------------------------------------- |
| [`packages/`](./packages/)                                                  | The components                                       |
| [`support/tokens`](./support/tokens/)                                       | The design tokens                                    |
| [`support/docs`](./support/docs/)                                           | The documentation site                               |
| [`support/storybook`](./support/storybook/)                                 | A playground, and the visual tests                   |
| [`support/cem-plugin-css-properties`](./support/cem-plugin-css-properties/) | Lists each element's tokens in its manifest          |
| [`tools/build`](./tools/build/)                                             | Makes the manifests, and the API tables in the docs  |
| [`tools/generate`](./tools/generate/)                                       | Makes a new component                                |
| [`tools/bench`](./tools/bench/)                                             | The budgets, and checks of the packages as published |
| [`tools/tsconfig`](./tools/tsconfig/)                                       | The TypeScript settings they all share               |

## Licence

MIT © Phil Parsons
