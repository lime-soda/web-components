# @lime-soda/mcp-server

## 0.1.4

### Patch Changes

- 91e4683: Fix the component tools, which fail in 0.1.2: the package was published without
  the manifest they read. The server also no longer prints startup
  text to stdout, which MCP reserves for messages, and reports each component's
  path relative to the repository.
- Updated dependencies [93bdbb4]
- Updated dependencies [232a0c1]
- Updated dependencies [0e09175]
  - @lime-soda/tokens@0.3.0

## 0.1.3

### Patch Changes

- 23bc505: Update runtime dependencies: style-dictionary 5.7 and glob 14 in the tokens,
  debug 4.4 in the manifest plugin, and the MCP SDK 1.32, zod 4.6, glob 14 and
  dotenv 18 in the MCP server.
- Updated dependencies [23bc505]
  - @lime-soda/tokens@0.2.1

## 0.1.2

### Patch Changes

- a172c96: Fetch the MCP Inspector on demand instead of depending on it.

  `pnpm run debug` now runs it through `pnpm dlx`, so it is no longer part of the
  workspace dependency graph. Vite reaches this repo through `vite-plus` →
  `vitest`, which depends on it across `^6 || ^7 || ^8`, and pnpm resolves one copy
  for everything. The inspector is a web application that needs Vite too, so its
  v2 release — which wants `^8.1.5` — pulled the whole workspace onto Vite 8 and
  moved the component tests onto a different bundler.

  Pinning Vite is not the answer: an override does hold everything at 7, but then
  the inspector's own web UI will not start, because it needs the Vite 8 internals
  `@vitejs/plugin-react` imports. It wants a different Vite than the test suite,
  which is a good reason for it not to share one.

## 0.1.1

### Patch Changes

- Updated dependencies [004aa74]
- Updated dependencies [7f573d4]
- Updated dependencies [f603a80]
  - @lime-soda/tokens@0.2.0

## 0.1.0

### Minor Changes

- c5b035d: Initial release version

### Patch Changes

- Updated dependencies [c5b035d]
  - @lime-soda/tokens@0.1.0
