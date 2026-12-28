#!/usr/bin/env node

import { ts } from '@custom-elements-manifest/analyzer';
import { glob } from 'glob';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Fills in the API tables in the docs.
 *
 * A page marks where a table goes and what it is of, and everything between the
 * two markers is written here:
 *
 *     <!-- api element ls-button -->
 *     <!-- /api -->
 *
 * - `element <tag> [table]`: an element's attributes, properties, methods, events,
 *   slots and parts, from its package's `custom-elements.json`. Naming one, such as
 *   `events`, gives that alone.
 * - `tokens <tag>`: its CSS custom properties, and what each is set to.
 * - `type <Name> [folder]`: an interface's members, from the package's source.
 *   With a folder, only those declared in it, which is how the options and
 *   methods that one grid module adds are listed.
 * - `theme <group>`: the tokens in one group of the theme, such as `color`.
 *
 * `--check` writes nothing, and fails if a page is out of date.
 */

const ROOT = path.resolve(import.meta.dirname, '../..');
const MARKER = /(<!-- api (\w+) (\S+)(?: (\S+))? -->)[\s\S]*?(<!-- \/api -->)/g;
const check = process.argv.includes('--check');

/** What a table cell can hold: one line, with nothing that would end the cell. */
const cell = (text) => (text ?? '').replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
const code = (text) => (text ? `\`${cell(text)}\`` : '');

/** The first paragraph. What follows it in the source is why, not what. */
const summary = (text) =>
  cell(
    (text ?? '')
      .split(/\n\s*\n/)[0]
      .replace(/\{@link ([^}]+)\}/g, (_, name) => `\`${name.trim()}\``),
  );

function table(headings, rows) {
  // A column with nothing in it says nothing.
  const used = headings.map((_, index) => rows.some((row) => row[index]));
  const line = (row) => `| ${row.filter((_, index) => used[index]).join(' | ')} |`;
  return [line(headings), line(headings.map(() => '---')), ...rows.map(line)].join('\n');
}

const section = (title, headings, rows) =>
  rows.length === 0 ? [] : [{ title, body: table(headings, rows) }];

function elementIn(packageDir, tag) {
  const file = path.join(packageDir, 'custom-elements.json');
  if (!existsSync(file)) throw new Error(`${file} is missing. Run \`pnpm build\` first.`);
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  const found = manifest.modules
    .flatMap((module) => module.declarations ?? [])
    .find((declaration) => declaration.tagName === tag);
  if (!found) throw new Error(`No element ${tag} in ${file}`);
  return found;
}

function element(packageDir, tag, only) {
  const found = elementIn(packageDir, tag);
  const attributes = (found.attributes ?? []).filter(
    ({ name }) => !name.startsWith('aria-') && name !== 'tabindex',
  );
  const attributeFields = new Set((found.attributes ?? []).map(({ fieldName }) => fieldName));
  const members = (found.members ?? []).filter(
    (member) => !member.privacy && !member.static && !member.name.startsWith('#'),
  );
  const properties = members.filter(
    ({ kind, name }) => kind === 'field' && !attributeFields.has(name),
  );
  const methods = members.filter(
    ({ kind, name }) => kind === 'method' && !name.endsWith('Callback'),
  );
  const parameters = (method) =>
    (method.parameters ?? []).map(({ name, type }) => `${name}: ${type?.text}`).join(', ');

  const sections = [
    ...section(
      'Attributes and properties',
      ['Name', 'Type', 'Default', 'Description'],
      attributes.map(({ name, type, default: value, description }) => [
        code(name),
        code(type?.text),
        code(value),
        summary(description),
      ]),
    ),
    ...section(
      'Properties',
      ['Name', 'Type', 'Description'],
      properties.map(({ name, type, description }) => [
        code(name),
        code(type?.text),
        summary(description),
      ]),
    ),
    ...section(
      'Methods',
      ['Method', 'Description'],
      methods.map((method) => [
        code(`${method.name}(${parameters(method)})`),
        summary(method.description),
      ]),
    ),
    ...section(
      'Events',
      ['Event', 'Sent when'],
      (found.events ?? []).map(({ name, description }) => [code(name), summary(description)]),
    ),
    ...section(
      'Slots',
      ['Slot', 'Description'],
      (found.slots ?? []).map(({ name, description }) => [
        name ? code(name) : 'default',
        summary(description),
      ]),
    ),
    ...section(
      'Parts',
      ['Part', 'Description'],
      (found.cssParts ?? []).map(({ name, description }) => [code(name), summary(description)]),
    ),
  ];
  if (!only) return sections.map(({ title, body }) => `**${title}**\n\n${body}`).join('\n\n');
  const wanted = sections.find(({ title }) => title.toLowerCase() === only);
  if (!wanted) throw new Error(`${tag} has no ${only}`);
  return wanted.body;
}

function tokens(packageDir, tag) {
  const found = elementIn(packageDir, tag);
  const file = path.join(ROOT, 'support/tokens/dist', `${tag.replace(/^ls-/, '')}.js`);
  // What a token is set to, rather than the light mode's value of it, which is
  // all the manifest has.
  const values = new Map(
    [...readFileSync(file, 'utf8').matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
  return table(
    ['Property', 'Default', 'Description'],
    (found.cssProperties ?? []).map(({ name, description }) => {
      if (!values.has(name)) throw new Error(`${name} is not set in ${file}`);
      return [code(name), code(values.get(name)), summary(description)];
    }),
  );
}

const interfaces = new Map();

/** Type names that stand for a choice of strings, which are shown in their place. */
const choices = new Map();

function addChoices({ name, type }) {
  const options = ts.isUnionTypeNode(type) ? [...type.types] : [];
  if (options.length > 0 && options.every(ts.isLiteralTypeNode)) {
    choices.set(name.text, options.map((option) => option.getText()).join(' | '));
  }
}

/** Every interface in a package's source. One name can be declared many times. */
function interfacesIn(packageDir) {
  if (interfaces.has(packageDir)) return interfaces.get(packageDir);
  const found = [];
  const files = glob.sync('src/**/*.ts', { cwd: packageDir, ignore: '**/*.test.ts' }).sort();
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(path.join(packageDir, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node) => {
      if (ts.isInterfaceDeclaration(node)) found.push({ file, node });
      else if (ts.isTypeAliasDeclaration(node)) addChoices(node);
      else ts.forEachChild(node, visit);
    };
    visit(source);
  }
  interfaces.set(packageDir, found);
  return found;
}

function type(packageDir, name, folder) {
  const rows = [];
  const add = (wanted) => {
    const declarations = interfacesIn(packageDir).filter(
      ({ file, node }) =>
        node.name.text === wanted &&
        // Without a folder, what the package itself declares: a module's own
        // additions are listed on its page.
        (folder ? path.dirname(file) === `src/${folder}` : !inModuleBlock(node)),
    );
    if (declarations.length === 0) throw new Error(`No interface ${wanted} in ${packageDir}`);

    for (const { node } of declarations) {
      for (const clause of node.heritageClauses ?? []) {
        for (const parent of clause.types) add(parent.expression.getText());
      }
      for (const member of node.members) {
        const internal = ts.getJSDocTags(member).some((tag) => tag.tagName.text === 'internal');
        if (internal || !member.name) continue;
        rows.push(memberRow(member));
      }
    }
  };
  add(name);

  const methods = rows.filter(({ method }) => method);
  const properties = rows.filter(({ method }) => !method);
  return [
    ...section(
      'Properties',
      ['Name', 'Type', 'Description'],
      properties.map(({ label, value, description }) => [code(label), code(value), description]),
    ),
    ...section(
      'Methods',
      ['Method', 'Description'],
      methods.map(({ label, description }) => [code(label), description]),
    ),
  ]
    .map(({ body }) => body)
    .join('\n\n');
}

function inModuleBlock(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isModuleBlock(parent)) return true;
  }
  return false;
}

function memberRow(member) {
  const name = member.name.getText();
  const optional = member.questionToken ? '?' : '';
  const description = summary(
    ts
      .getJSDocCommentsAndTags(member)
      .filter(ts.isJSDoc)
      .map((doc) => ts.getTextOfJSDocComment(doc.comment))
      .at(-1),
  );
  if (ts.isMethodSignature(member)) {
    const label = member
      .getText()
      .replace(/;$/, '')
      .replace(/,(\s*\))/, '$1');
    return { label, method: true, description };
  }
  const value = member.type?.getText();
  return { label: `${name}${optional}`, value: choices.get(value) ?? value, description };
}

/** The tokens an application can use for its own styles, from one theme file. */
function theme(_, group) {
  const read = (file) => JSON.parse(readFileSync(path.join(ROOT, 'support/tokens', file), 'utf8'));
  const primitives = read('definitions/size.json');
  const valueOf = (reference) =>
    typeof reference === 'string' && reference.startsWith('{size.')
      ? reference
          .slice(1, -1)
          .split('.')
          .reduce((node, key) => node?.[key], primitives)?.$value
      : undefined;

  const rows = [];
  const walk = (node, names) => {
    if (node.$value !== undefined) {
      const name = names.join('-').replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      rows.push([
        code(`--ls-${name}`),
        code(valueOf(node.$value)),
        summary(node.$description).split('. ')[0],
      ]);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith('$')) walk(child, [...names, key]);
    }
  };
  for (const file of glob.sync('support/tokens/theme/light/*.json', { cwd: ROOT }).sort()) {
    const groups = read(path.relative('support/tokens', file));
    if (groups[group]) walk(groups[group], [group]);
  }
  if (rows.length === 0) throw new Error(`No theme tokens in ${group}`);
  return table(['Property', 'Value', 'Use'], rows);
}

const KINDS = { element, tokens, type, theme };

/** Spacing aside, as the formatter pads a table to line its columns up. */
const words = (text) => text.replace(/-{3,}/g, '---').replace(/\s+/g, ' ');

const pages = glob
  .sync(['docs/*.md', 'packages/*/README.md', 'packages/*/docs/**/*.md', 'support/tokens/*.md'], {
    cwd: ROOT,
    absolute: true,
  })
  .sort();

const stale = [];
for (const page of pages) {
  const before = readFileSync(page, 'utf8');
  const packageDir = page.replace(/(\/packages\/[^/]+)\/.*$/, '$1');
  const after = before.replace(MARKER, (_, open, kind, name, folder, close) => {
    const build = KINDS[kind];
    if (!build) throw new Error(`${page}: there is no "${kind}" table`);
    return `${open}\n\n${build(packageDir, name, folder)}\n\n${close}`;
  });
  if (words(after) === words(before)) continue;
  stale.push(page);
  if (!check) writeFileSync(page, after);
}

const names = stale.map((page) => path.relative(ROOT, page)).join('\n  ');
if (stale.length === 0) console.log(`The API tables in ${pages.length} pages are up to date.`);
else if (check) {
  console.error(`Out of date. Run \`pnpm docs:api\` and commit:\n  ${names}`);
  process.exitCode = 1;
} else {
  execFileSync('pnpm', ['exec', 'vp', 'fmt', ...stale], { cwd: ROOT, stdio: 'inherit' });
  console.log(`Updated:\n  ${names}`);
}
