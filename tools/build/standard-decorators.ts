import { transform } from 'esbuild';
import type { Plugin } from 'vite';

/**
 * Compiles standard decorators and `accessor`, which no browser runs yet.
 *
 * Every component uses them, and a served module that keeps them fails to parse.
 *
 * Only until vite-plus includes Vite 8.4.6, the first whose own compiler does it.
 * Then delete this, and what uses it needs `oxc: { target: 'es2022' }` instead.
 */
export function standardDecorators(): Plugin {
  return {
    name: 'standard-decorators',
    enforce: 'pre',
    transform: {
      filter: { id: /\.ts(\?|$)/, code: /^\s*@\w+\(|\baccessor\s/m },
      handler: (code, id) =>
        transform(code, { loader: 'ts', target: 'es2022', sourcefile: id, sourcemap: true }),
    },
  };
}
