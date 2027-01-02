import { defineConfig } from 'vite-plus';

// Both read the site that `build` has written, so build it first. Turbo does.
export default defineConfig({
  test: {
    testTimeout: 60_000,
    projects: [
      { extends: true, test: { name: 'node', include: ['test/*.node.test.ts'] } },
      // Opens the site in browsers of its own, as a reader would.
      { extends: true, test: { name: 'browser', include: ['test/*.site.test.ts'] } },
    ],
  },
});
