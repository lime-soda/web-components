import { standardDecorators } from '@lime-soda/build/standard-decorators';
import { defineConfig } from 'vite-plus';

/**
 * The grid's budgets for work that needs no browser.
 *
 * Here and not in `tools/bench`, as they time parts that the package does not
 * export. Apart from the tests' own config, so that `pnpm test` leaves them out.
 */
export default defineConfig({
  resolve: {
    conditions: ['development', 'browser', 'import', 'module', 'default'],
  },
  plugins: [standardDecorators()],
  test: {
    environment: 'node',
    include: ['src/**/*.bench.ts'],
    // Slower than tests, and must not be cut short on a loaded CI box.
    testTimeout: 120_000,
  },
});
