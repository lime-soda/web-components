import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BUTTON = join(import.meta.dirname, '../../packages/button/package.json');

export default function (plop) {
  /*
   * The button's, read when a component is generated. Versions written into the
   * template are ones Renovate cannot see, and they had fallen two majors of
   * TypeScript behind the packages they were meant to match.
   */
  plop.setHelper('componentDevDependencies', () => {
    const { devDependencies } = JSON.parse(readFileSync(BUTTON, 'utf8'));
    return JSON.stringify(devDependencies, null, 2).replaceAll('\n', '\n  ');
  });

  plop.setGenerator('package', {
    description: 'Generate a new component package',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'component name, without the ls- prefix',
        // It becomes a tag, a package and a custom property prefix, and this is
        // what all three allow.
        validate: (name) =>
          /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name) || 'Use lowercase words joined by hyphens',
      },
    ],
    actions: [
      {
        type: 'addMany',
        base: 'templates/package/',
        destination: 'packages/{{name}}',
        templateFiles: 'templates/package/**',
      },
      {
        type: 'addMany',
        base: 'templates/tokens/',
        destination: 'support/tokens/components',
        templateFiles: 'templates/tokens/**',
      },
      () =>
        'Next: add the package to devDependencies in support/mcp-server/package.json, then run pnpm install and pnpm build',
    ],
  });
}
