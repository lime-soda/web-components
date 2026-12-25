import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

/**
 * Every event the grid sends is documented on the grid, and nothing else is.
 *
 * Modules dispatch through the grid's own `emit`, which takes the event's name
 * as a variable, so the manifest analyser cannot see any of them: the `@fires`
 * tags are the only record. Six events shipped without one.
 *
 * Asserted against the source for the same reason the part names are — the
 * manifest is a build artefact, and this has to pass on a clean checkout.
 */

const SOURCE = join(import.meta.dirname, '..');

function sources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) sources(path, out);
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) out.push(path);
  }
  return out;
}

const allSource = sources(SOURCE)
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');

/** Names declared in a `*_EVENTS` map, or written out at the dispatch. */
const sent = new Set([
  ...[...allSource.matchAll(/\b[A-Z]+_EVENTS = \{([^}]*)\}/g)].flatMap((match) =>
    [...match[1]!.matchAll(/'(ls-grid-[a-z-]+)'/g)].map((name) => name[1]!),
  ),
  ...[...allSource.matchAll(/\bdispatch\(\s*'(ls-grid-[a-z-]+)'/g)].map((match) => match[1]!),
]);

const documented = new Set(
  [
    ...readFileSync(join(import.meta.dirname, 'grid.ts'), 'utf8').matchAll(/@fires\s+([a-z-]+)/g),
  ].map((match) => match[1]!),
);

describe('event documentation', () => {
  it('finds the events of both kinds', () => {
    // Guards the two patterns above. If either stopped matching, the checks
    // below would pass by having nothing to look at.
    expect(sent).toContain('ls-grid-ready');
    expect(sent).toContain('ls-grid-sort-changed');
  });

  it('documents every event the grid sends', () => {
    const missing = [...sent].filter((name) => !documented.has(name)).sort();

    expect(missing, `sent but undocumented: ${missing.join(', ')}`).toEqual([]);
  });

  it('documents nothing the grid does not send', () => {
    const phantom = [...documented].filter((name) => !sent.has(name)).sort();

    expect(phantom, `documented but never sent: ${phantom.join(', ')}`).toEqual([]);
  });
});
