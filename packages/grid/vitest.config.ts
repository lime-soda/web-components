import { standardDecorators } from '@lime-soda/build/standard-decorators';
import { playwright } from 'vite-plus/test/browser-playwright';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  // Resolve workspace imports to source during tests, matching the `development`
  // export condition used by Storybook.
  resolve: {
    conditions: ['development', 'browser', 'import', 'module', 'default'],
  },
  plugins: [standardDecorators()],
  test: {
    projects: [
      {
        // Pure units: stores, projection stages, layout engines. No DOM required,
        // so these stay fast enough to run on every save.
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.browser.test.ts'],
        },
      },
      {
        // Custom elements, real layout measurement and real IntersectionObserver.
        // jsdom cannot do any of those three, which is why these run in real browsers.
        extends: true,
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.ts'],
          setupFiles: ['./vitest.setup.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
          },
        },
      },
    ],
  },
});
