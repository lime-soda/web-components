# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## Development Commands

### Build Commands

- `pnpm build` - Build everything using Turbo: packages, types, manifests and
  Storybook
- `pnpm --filter @lime-soda/storybook build` - Build Storybook alone, into
  `support/storybook/storybook-static`. Needs the packages built first

### Development Commands

- `pnpm dev:storybook` - Start Storybook development server on port 6006
- `pnpm dev:docs` - Serve the documentation site on port 4000. Needs the packages
  built first
- `pnpm test` - Run every package's tests (`test:node` / `test:browser` to pick
  one half)
- `pnpm test:browsers` - Install the Chromium, Firefox and WebKit that the
  browser tests drive. Needed once per machine; CI does not run it, because its
  browser job runs inside Playwright's own image
- `pnpm bench` - Run the grid's performance budgets
- `pnpm size` - Check what crosses the wire against its budget (`size-limit`).
  Needs `pnpm build` first, since it measures the published files
- `pnpm docs:api` - Fill in the API tables in the docs, from the source comments.
  Needs `pnpm build` first. `pnpm docs:check` fails if they are out of date, and
  CI runs it
- `pnpm check` - Formatting, lint and types in one pass (`check:fix` to fix)

### Component Generation

- `pnpm create-component` - Interactive component generator using Plop
- Uses templates from `tools/generate/templates/` to scaffold new components

### Individual Package Commands

- `tsc -p tsconfig.build.json` - Build a package: one pass emits both the
  JavaScript and the declarations
- `build-manifest` - Generate `custom-elements.json`, including each element's
  CSS custom properties from the design tokens (from `@lime-soda/build`)

## Project Architecture

### Monorepo Structure

This is a pnpm workspace monorepo with packages organized into:

- `packages/` - Web components (e.g., `@lime-soda/button`, `@lime-soda/grid`)
- `support/` - Design tokens (`@lime-soda/tokens`), Storybook and the
  documentation site
- `tools/` - Build tools, generators and benchmarks (`@lime-soda/build`,
  `@lime-soda/generate`, `@lime-soda/bench`)

### Web Components Framework

- Built with **Lit** (version 3.3.0) for web components
- Uses TypeScript decorators (`@customElement`, `@property`)
- Components follow the `ls-` prefix convention (e.g., `ls-button`, `ls-grid`)
- Shadow DOM with CSS custom properties for theming
- **Standard (TC39) decorators**, not the legacy experimental ones, so reactive
  properties are declared with the `accessor` keyword:
  `@property({ type: String }) accessor size = 'md'`. Anything that compiles or
  serves this code must target ES2022 or lower — left at `esnext`, `accessor`
  survives into the output and bundlers cannot parse it.

### Testing & Documentation

- **Docs** are Markdown and ship in the npm packages: each package's
  `README.md`, and `packages/grid/docs/` with a page per feature. The top-level
  `docs/` is local and not in git.
  What is between `<!-- api … -->` markers is generated: change the source comment, never
  the page
- **The documentation site** is `support/docs`, made with Eleventy from those
  same Markdown files. Its pages arrive with the components already drawn, by Lit's
  server rendering, and it uses the packages as an application would: from
  `dist`. An `html` example in a README is shown working, so it has to work
- **Storybook** for component documentation and visual testing, with Chromatic
  for visual regression
- **Vitest** with browser testing using Playwright
- Storybook stories carry integration tests via `@storybook/addon-vitest`
- Component packages also have their own suite of `*.browser.test.ts` files
  running in real Chromium, Firefox and WebKit, as the stories do, because
  shadow DOM, focus and layout measurement have no useful answer in jsdom.
  `packages/grid` adds a `node` project for its
  pure units (store, projection, layout engines)
- Accessibility is tested twice on purpose: `@storybook/addon-a11y` checks the
  themed component as rendered in a story, and axe runs directly in the browser
  tests over every variant, with `color-contrast` disabled there because the
  harness has no theme
- `tools/bench` holds budgets rather than timings — published bundle sizes and
  grid render performance — so an order-of-magnitude regression fails CI. Those
  for the grid's internals are in `packages/grid`, as `*.bench.ts`

### Build System

- **Turbo** for build orchestration
- **tsc** builds every package: one pass emits the JavaScript and the
  declarations, from a `tsconfig.build.json` that excludes the colocated tests
- **Style Dictionary** for design token compilation
- Every package extends `@lime-soda/tsconfig`; there is no second base config.
  `noEmit` is on there, so a package that is meant to emit turns it off in its
  own build config

### Design System

Three tiers. A component token may alias a token in either of the other two:

1. **Primitives** in `support/tokens/definitions/` — `--ls-color-teal-600`, the
   raw palette and scales. Teal is the primary hue and taupe the secondary,
   both muted: the screens this system dresses are mostly coloured data, and a
   saturated accent competes with it
2. **Semantic** in `support/tokens/theme/{light,dark}/` —
   `--ls-color-background-default`. Combined into a single stylesheet where
   the two modes differ by CSS `light-dark()`, so light and dark follow
   `color-scheme` rather than a class or a media query of their own. A colour is
   named by its use, then its role or variation, then its state:
   `--ls-color-background-primary-hover`, `--ls-color-text-on-primary`
3. **Component** in `support/tokens/components/<name>.json` — `--button-*`,
   `--grid-*`, named after the element minus its `ls-` prefix, which is the
   mapping `@lime-soda/cem-plugin-css-properties` relies on. Then the part or
   variant, the property and the state: `--button-primary-background-hover`

The first two tiers start with `ls`, because they are set on `:root` beside an
application's own properties. The build adds it, so it is not in the JSON or in
a reference: `{color.text.default}`. A component token does not take it, as it
already starts with the component's name.

**No literal values in component styles.** A component imports
`@lime-soda/tokens/<name>`, puts `tokens.props` first in its `static styles`,
and reads `var(--<name>-*)` from there. That is what makes the whole system
themeable from one place, and why a hard-coded colour in a component is a bug
rather than a shortcut.

An application must load `@lime-soda/tokens/variables.css`, which defines the
first two tiers. Without it the component tokens reference nothing.

Two things to preserve when changing the palette or the scales:

- **Contrast.** Every foreground/background pairing in the semantic tier clears
  WCAG AA (4.5:1) in both modes; the tightest is 5.48:1. Note that the accent
  inverts between modes — `--ls-color-text-on-primary` is white on light and
  near-black on dark, because white on the lighter dark-mode teal is 2.87:1.
  The Storybook a11y addon gates on this, so a regression fails the test run.
- **Density.** The scales sit one step below a typical UI: 13px body text, 2px
  to 16px component spacing, 24px grid rows. It is a trading surface, and the
  currency is rows on screen.

### Key Patterns

- A package's main entry has the class and registers nothing. Its `/define` entry
  registers the element, through the `define<Name>()` the main entry exports. The
  grid's layout entries do the same job. Only `/define` and the layout entries are
  listed in `sideEffects`
- A grid module registers the elements it draws in `init`, never on import
- TypeScript declarations extend `HTMLElementTagNameMap` for type safety
- Package exports use dual ESM/TypeScript formats in `package.json`
- Storybook stories include interactive tests using `@storybook/addon-vitest`

## Linting & Type Checking

Run `pnpm check` to check code quality: **Vite+** (`vp`) runs oxlint, oxfmt and
the type checker in one pass, configured in `vite.config.ts`.

- Type-aware linting is on, so lint sees what the compiler sees
- `no-unused-vars` is an error rather than a warning: a warning fails nothing,
  so dead code accumulates exactly as it did with no linter at all
- A pre-commit hook (`.vite-hooks/pre-commit` → `vp staged`) formats and applies
  fixable lint rules to staged files, so a fix lands in the commit that needed
  it
- Always use variables from the design tokens package when styling components
  and stories
