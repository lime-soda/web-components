import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import * as tokens from '@lime-soda/tokens/grid';
import { propertyOf } from './read-token.js';

/**
 * Keeps the grid's tokens and its styles in step.
 *
 * Styles use the generated exports, so a token that has gone is a compile error.
 * What the compiler cannot see is a token nothing uses, or a style that goes
 * around the exports.
 */

const SRC = join(import.meta.dirname, '..');

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      sourceFiles(path, out);
    } else if (/\.(ts|css)$/.test(entry) && !entry.endsWith('.test.ts')) {
      out.push(path);
    }
  }
  return out;
}

const files = sourceFiles(SRC);

/** `cell.border` → `--grid-cell-border`, for every token there is. */
const properties = new Map<string, string>();
for (const [name, value] of Object.entries(tokens)) {
  if (name === 'props' || name === 'default') continue;
  if ('cssText' in value) {
    properties.set(name, propertyOf(value));
    continue;
  }
  for (const [key, token] of Object.entries(value)) {
    properties.set(`${name}.${key}`, propertyOf(token));
  }
}
const declared = new Set(properties.values());
const sources = files.map((file) => ({ file, source: readFileSync(file, 'utf8') }));

const matching = (pattern: RegExp) =>
  sources.flatMap(({ file, source }) =>
    [...source.matchAll(pattern)].map((match) => `${file}: ${match[0]}`),
  );

describe('theme coverage', () => {
  it('uses every token', () => {
    const used = new Set(
      sources.flatMap(({ source }) =>
        [...source.matchAll(/\btokens\.([a-zA-Z]+(?:\.[a-zA-Z]+)?)/g)].map((match) => match[1]!),
      ),
    );
    const isUsed = (name: string) => used.has(name) || used.has(`${name}.cssText`);

    expect([...properties.keys()].filter((name) => !isUsed(name))).toEqual([]);
  });

  it('reads tokens through their exports, never by name', () => {
    // A name typed by hand keeps working until the token is renamed, and then
    // fails silently. What the grid measures and sets for itself is `--_grid-`.
    expect(matching(/(?:var\(|')--grid-[a-z0-9-]+/g)).toEqual([]);
  });

  it('has no literal border, outline offset or duration', () => {
    expect(
      matching(
        /(?:border[a-z-]*|outline(?:-offset)?|transition|animation):[^;$]*?\b[1-9][\d.]*(?:px|r?em|m?s)\b/g,
      ),
    ).toEqual([]);
  });

  it('has no literal padding, line style or easing', () => {
    // `padding: 0;` alone is left out: it clears the padding for content that
    // fills its box, or clears the browser's own from a control.
    expect(
      matching(
        /padding(?:-[a-z]+)?:\s*[\d.]+(?:[a-z]+)?\s+[^;]+|\b(?:solid|dashed|dotted)\s+\$\{|easing: '[^']+'/g,
      ),
    ).toEqual([]);
  });

  it('names each token under the grid prefix', () => {
    for (const property of declared) expect(property).toMatch(/^--grid-[a-z]+(-[a-z]+)*$/);
  });
});
