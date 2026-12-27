# @lime-soda/build

Two scripts that describe the components, from their source, and a Vite plugin.

## `build-manifest`

Run in a component's package, as `pnpm build:manifest`. It writes `custom-elements.json`,
which lists each element's attributes, properties, events, slots, parts and CSS custom
properties. The last come from the design tokens, through
[`@lime-soda/cem-plugin-css-properties`](../../support/cem-plugin-css-properties/). The
file is published with the package.

## `build-docs.js`

Run from the root, as `pnpm docs:api`, after `pnpm build`. It fills in the API tables in the
docs, which are committed. A page says where each goes and what it is of:

```md
<!-- api element ls-button -->
<!-- /api -->
```

| Marker                      | Lists                                                                             |
| --------------------------- | --------------------------------------------------------------------------------- |
| `api element <tag> [table]` | An element's attributes, methods, events and so on, or one such as `events`       |
| `api tokens <tag>`          | Its CSS custom properties, and what each is set to                                |
| `api type <Name> [folder]`  | An interface's members, or only those declared in a folder of the package's `src` |
| `api theme <group>`         | The theme's tokens in a group, such as `color`                                    |

A description is the first paragraph of the comment in the source. So to change what a table
says, change the comment.

`pnpm docs:check` fails if a page is out of date, and CI runs it.

## `standard-decorators`

A Vite plugin that compiles the components' decorators, for the tests and Storybook. A
component's `vitest.config.ts` includes it. It goes once Vite+ has a Vite that does the same.
