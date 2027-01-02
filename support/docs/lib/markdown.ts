import { readFileSync } from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import { createCssVariablesTheme, createHighlighter } from 'shiki';
import { ROOT, resolveLink, type Page } from './pages.ts';

export interface Heading {
  id: string;
  text: string;
}

export interface Rendered {
  /** Everything before the first heading or block of code. */
  lead: string;
  rest: string;
  /** The headings to list beside the page. */
  headings: Heading[];
  /** The first sentence, with no markup, for search engines and the list of components. */
  summary: string;
}

const highlighter = await createHighlighter({
  // Its colours are custom properties, which the site's stylesheet takes from the tokens.
  themes: [createCssVariablesTheme({ name: 'tokens', variablePrefix: '--code-' })],
  langs: ['ts', 'html', 'css', 'sh', 'json'],
});
const LANGUAGES: Record<string, string> = { bash: 'sh' };

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export function highlight(code: string, language: string): string {
  const lang = LANGUAGES[language] ?? language;
  return highlighter.codeToHtml(code.trimEnd(), { lang: lang || 'text', theme: 'tokens' });
}

/** The id GitHub gives a heading, so that one link works in both places. */
const slug = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replaceAll(' ', '-');

/** A piece of HTML with one of our elements in it, which can be shown working. */
const isLive = (code: string) => /<ls-(?!grid)/.test(code) && !code.includes('<ls-grid');

/** The groups of the theme's tokens that can be drawn beside their names. */
const SAMPLE = /^--ls-(color|spacing|radius|typography)-/;

const md = new MarkdownIt({ html: true });

md.renderer.rules.fence = (tokens, index) => {
  const { content, info } = tokens[index]!;
  const code = highlight(content, info.trim());
  if (info.trim() !== 'html' || !isLive(content)) return code;
  return `<docs-example>${content.trim()}<div slot="code">${code}</div></docs-example>`;
};

md.renderer.rules.code_inline = (tokens, index) => {
  const { content } = tokens[index]!;
  const code = `<code>${escape(content)}</code>`;
  const group = SAMPLE.exec(content)?.[1];
  const named = tokens.length === 1 && group !== undefined && !content.includes('*');
  if (!named) return code;
  const text = group === 'typography' ? 'Fizz' : '';
  return `<span class="sample sample-${group}" style="--sample: var(${content})" aria-hidden="true">${text}</span>${code}`;
};

// A wide table scrolls by itself, and not the page.
md.renderer.rules.table_open = () =>
  '<div class="table" tabindex="0" role="group" aria-label="Table"><table>';
md.renderer.rules.table_close = () => '</table></div>';

export function renderPage(page: Page): Rendered {
  const text = readFileSync(path.join(ROOT, page.source), 'utf8');
  const tokens = md.parse(text, {});
  const headings: Heading[] = [];
  const used = new Map<string, number>();

  tokens.forEach((token, index) => {
    const inline = tokens[index + 1];
    if (token.type === 'heading_open') {
      const name = (inline?.children ?? []).map(({ content }) => content).join('');
      const base = slug(name);
      const count = used.get(base) ?? 0;
      used.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count}`;
      token.attrSet('id', id);
      token.attrSet('tabindex', '-1');
      if (token.tag === 'h2') headings.push({ id, text: name });
    }
    for (const child of token.children ?? []) {
      const href = child.attrGet('href');
      if (child.type === 'link_open' && href !== null) {
        child.attrSet('href', resolveLink(String(href), page.source));
      }
    }
  });

  // The page has a heading of its own, which is not always the file's.
  const title = tokens.findIndex(({ type, tag }) => type === 'heading_close' && tag === 'h1');
  const body = tokens.slice(title + 1);
  const end = body.findIndex(({ type }) => type === 'heading_open' || type === 'fence');
  const split = end === -1 ? body.length : end;
  const first = body.find(({ type }) => type === 'inline');
  const plain = (first?.children ?? [])
    .map(({ type, content }) => (type === 'softbreak' ? ' ' : content))
    .join('');

  return {
    lead: md.renderer.render(body.slice(0, split), md.options, {}),
    rest: md.renderer.render(body.slice(split), md.options, {}),
    headings,
    summary: /^.*?[.](?=\s|$)/.exec(plain)?.[0] ?? plain,
  };
}
