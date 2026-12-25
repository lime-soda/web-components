# @lime-soda/generate

Scaffolds a component package with [Plop](https://plopjs.com/).

```bash
# From the root of the monorepo
pnpm create-component
```

It asks for a name, in lowercase and without the `ls-` prefix, and writes:

```
packages/<name>/
├── README.md
├── package.json
├── index.ts                        # The package's entry point
├── global.d.ts
├── tsconfig.json
├── tsconfig.build.json
├── vitest.config.ts
├── vitest.setup.ts
└── src/
    ├── <Name>.ts                   # The element
    └── <name>.browser.test.ts      # Accessibility and tokens, in Chromium

support/tokens/components/<name>.json   # The component's design tokens
```

Then add `"@lime-soda/<name>": "workspace:*"` to the `devDependencies` of
`support/mcp-server`, which publishes every component's manifest, and run
`pnpm install` and `pnpm build`. The tokens have to be built before the
component compiles.

## Templates

They live in `templates/`, in Handlebars. The formatter is told to leave them
alone: it reads `.hbs` as HTML and reflows the code inside.

Development dependencies are copied from `packages/button` as a component is
generated, so there are no versions here to keep up to date.

`pnpm --filter @lime-soda/generate test` generates a component and compiles it.
