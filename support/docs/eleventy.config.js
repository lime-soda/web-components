import path from 'node:path';
import { buildAssets } from './lib/assets.ts';

const OUTPUT = 'dist';

export default function (config) {
  config.addPassthroughCopy({
    '../brand/logo-small.svg': 'assets/logo.svg',
    '../brand/logo-sticker.svg': 'assets/logo-sticker.svg',
  });
  config.on('eleventy.before', () => buildAssets(path.resolve(import.meta.dirname, OUTPUT)));

  // The pages are made from files all over the repository.
  config.addWatchTarget('../../packages/**/*.md');
  config.addWatchTarget('../tokens/README.md');
  config.addWatchTarget('./{client,content,samples,specimens}/**/*');
  // It looks for what a template imports, and cannot read TypeScript.
  config.setWatchJavaScriptDependencies(false);

  return { dir: { input: 'site', output: OUTPUT } };
}
