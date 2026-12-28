import { standardDecorators } from '@lime-soda/build/standard-decorators';
import { playwright } from 'vite-plus/test/browser-playwright';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  // Resolve workspace imports to source, matching the `development` export
  // condition Storybook uses.
  resolve: {
    conditions: ['development', 'browser', 'import', 'module', 'default'],
  },
  plugins: [standardDecorators()],
  test: {
    projects: [
      {
        // A custom element needs a real one. There is nothing here that jsdom
        // could answer: shadow DOM, focus and axe all want a browser.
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
