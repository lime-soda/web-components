import path from 'node:path';
import { build } from 'vite';
import { url } from './pages.ts';

/**
 * Builds the scripts and the stylesheet with Vite, as an application using the packages
 * would: from what they publish, and not from their source.
 */
export async function buildAssets(output: string): Promise<void> {
  await build({
    root: path.resolve(import.meta.dirname, '..'),
    configFile: false,
    logLevel: 'warn',
    base: url('/'),
    publicDir: false,
    build: {
      outDir: output,
      emptyOutDir: false,
      // `color-scheme` on part of a page needs this. See the README of the tokens.
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
      cssCodeSplit: false,
      rollupOptions: {
        input: { site: path.resolve(import.meta.dirname, '../client/site.ts') },
        output: {
          entryFileNames: 'assets/[name].js',
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/site[extname]',
        },
      },
    },
  });
}
