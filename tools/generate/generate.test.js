import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

/**
 * The generator, run as someone runs it, and its output handed to the compiler.
 *
 * Templates are not source, so nothing else here reads them: a formatter once
 * reflowed every one of them as HTML, and the generator went on cheerfully
 * producing components that could not be parsed.
 */

// Generated under this package's own node_modules, so that what a component
// imports resolves through this package's devDependencies, and git, the
// formatter and the linter all pass it by.
const SCRATCH = join(import.meta.dirname, 'node_modules', '.generated');

// `input`, because the component imports `@lime-soda/tokens/<name>` and that
// has to exist to be checked. The input's tokens include every one the template
// uses; a name of its own would need the tokens rebuilding first.
const NAME = 'input';

let root;

beforeAll(() => {
  mkdirSync(SCRATCH, { recursive: true });
  root = mkdtempSync(join(SCRATCH, 'run-'));
  execFileSync(process.execPath, [join(import.meta.dirname, 'index.js'), 'package', NAME], {
    cwd: root,
  });
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

const generated = (path) => readFileSync(join(root, path), 'utf8');

describe('a generated component', () => {
  it('compiles', () => {
    const tsc = join(import.meta.dirname, 'node_modules', '.bin', 'tsc');
    let output = '';
    try {
      execFileSync(tsc, ['--noEmit', '-p', join(root, 'packages', NAME)], { encoding: 'utf8' });
    } catch (error) {
      output = error.stdout || String(error);
    }

    expect(output).toBe('');
  }, 30_000);

  it('has a manifest that names it, with the versions the button uses', () => {
    const manifest = JSON.parse(generated(`packages/${NAME}/package.json`));
    const button = JSON.parse(
      readFileSync(join(import.meta.dirname, '../../packages/button/package.json'), 'utf8'),
    );

    expect(manifest.name).toBe(`@lime-soda/${NAME}`);
    expect(manifest.devDependencies).toEqual(button.devDependencies);
  });

  it('comes with the tokens it imports', () => {
    const tokens = JSON.parse(generated(`support/tokens/components/${NAME}.json`));

    expect(Object.keys(tokens)).toEqual([NAME]);
  });
});
