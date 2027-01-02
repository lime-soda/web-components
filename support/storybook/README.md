# @lime-soda/storybook

A playground for each component, and the tests of how they look and behave. It is not published.

```sh
pnpm dev:storybook                             # from the root, at http://localhost:6006
pnpm --filter @lime-soda/storybook test        # every story, in Chromium, Firefox and WebKit
pnpm --filter @lime-soda/storybook build       # after `pnpm build`
```

It runs the components from their source, so a change shows without a build. The tokens are
built, so run `pnpm --filter @lime-soda/tokens build` after changing one.

## Stories

Each component has a folder in `stories/`:

| File                           | Has                                                                 |
| ------------------------------ | ------------------------------------------------------------------- |
| `<name>.stories.ts`            | The playground, with a control for each setting                     |
| `appearance.tests.stories.ts`  | How it looks in each variant and state. Chromatic compares pictures |
| `interaction.tests.stories.ts` | What it does, as `play` functions                                   |

The grid has more of them, one for each feature.

Every story is a test. It fails if it throws, if its `play` function does, or if axe finds an
accessibility problem, contrast included.

- Use tokens for any styling in a story, as in the components.
- The grid's data is in `stories/grid/drink-data.ts`, a made-up soda exchange.

## Chromatic

CI sends every story to Chromatic, which shows what looks different from the last picture that
was accepted. A difference does not fail CI, so look at it there.
