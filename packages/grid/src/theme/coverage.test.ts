import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { THEME_TOKENS, customPropertyFor } from './tokens.js';

/**
 * Keeps the theme schema honest against the source.
 *
 * Components reference tokens through the generated module — `${tokens.border}`
 * rather than `var(--grid-border)` — so the compiler already refuses a name that
 * is not a token. What it cannot see is the other direction, or the handful of
 * places that still write a property name as a string: internal geometry a
 * component sets and reads itself.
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
const declaredProperties = new Set(THEME_TOKENS.map(customPropertyFor));

const nameToProperty = new Map<string, string>(
  THEME_TOKENS.map((token) => [token, customPropertyFor(token)]),
);

const usages = new Map<string, string[]>();
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  // Through the generated module, as a raw `var()`, or as a quoted name where a
  // component writes one at runtime, as it does the row height.
  const patterns = /\btokens\.([A-Za-z]+)|var\((--grid-[a-z0-9-]+)|'(--grid-[a-z0-9-]+)'/g;
  for (const match of source.matchAll(patterns)) {
    const [, tokenName, cssVar, quoted] = match;
    const property = tokenName === undefined ? (cssVar ?? quoted) : nameToProperty.get(tokenName);
    if (property === undefined) continue;
    usages.set(property, [...(usages.get(property) ?? []), file]);
  }
}

describe('theme coverage', () => {
  it('uses the --grid- prefix for declared tokens alone', () => {
    // What the grid measures and passes to its own stylesheets is `--_grid-`,
    // so that a name says whether a consumer may set it.
    const undeclared = [...usages.keys()].filter((property) => !declaredProperties.has(property));

    expect(undeclared, `undeclared custom properties: ${undeclared.join(', ')}`).toEqual([]);
  });

  it('reads tokens through their exports, never by name', () => {
    // A name typed by hand keeps working until the token is renamed, and then
    // fails silently. An export that has gone is a compile error.
    const offenders = files.flatMap((file) =>
      [
        ...readFileSync(file, 'utf8').matchAll(
          /var\((--grid-[a-z0-9-]+)|getPropertyValue\('(--[^']+)/g,
        ),
      ]
        .map((match) => match[1] ?? match[2]!)
        .filter((property) => declaredProperties.has(property))
        .map((property) => `${file}: ${property}`),
    );

    expect(offenders).toEqual([]);
  });

  it('has no literal border, outline offset or duration', () => {
    const literal =
      /(?:border[a-z-]*|outline(?:-offset)?|transition|animation):[^;$]*?\b[1-9][\d.]*(?:px|r?em|m?s)\b/g;
    const offenders = files.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(literal)].map((match) => `${file}: ${match[0]}`),
    );

    expect(offenders).toEqual([]);
  });

  it('declares every token in the design system, and nothing else', () => {
    // The defaults are design tokens, not a stylesheet in this package: Style
    // Dictionary turns components/grid.json into the `props` block the host
    // adopts. This is the seam between the two, and it goes wrong in both
    // directions — a token on the type with no design token behind it has
    // nothing to override, and a design token nothing reads is dead weight in
    // a published stylesheet.
    const definitions = JSON.parse(
      readFileSync(join(SRC, '../../../support/tokens/components/grid.json'), 'utf8'),
    ) as { grid: Record<string, unknown> };
    const declared = Object.keys(definitions.grid).filter((key) => !key.startsWith('$'));

    expect([...declared].sort()).toEqual([...THEME_TOKENS].sort());
  });

  it('has no inline style attributes with literal declarations in components', () => {
    // styleMap is allowed — it is how dynamic geometry reaches CSS. A literal
    // `style="color: red"` is not.
    const offenders: string[] = [];

    for (const file of files) {
      if (!file.endsWith('.ts')) continue;
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/style="[^"]*:[^"]*"/g)) {
        // The doc comment on CellRendererElement shows consumer code, not ours.
        const line = source.slice(0, match.index).split('\n').length;
        const context = source.split('\n')[line - 1] ?? '';
        if (context.trimStart().startsWith('*')) continue;
        offenders.push(`${file}:${line} ${match[0].slice(0, 60)}`);
      }
    }

    expect(offenders, `inline styles found:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('exposes every token the components actually read', () => {
    // The converse of the first test: a declared token nothing reads is dead
    // weight in the public type.
    const unread = THEME_TOKENS.map(customPropertyFor).filter((property) => !usages.has(property));

    expect(unread, `declared but never read: ${unread.join(', ')}`).toEqual([]);
  });
});
