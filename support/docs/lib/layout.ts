import { readFileSync } from 'node:fs';
import { REPOSITORY, pages, sourceUrl, url, type Page } from './pages.ts';
import { renderPage, type Heading } from './markdown.ts';
import { palette } from './palette.ts';
import { serverRender } from './server-render.ts';

const GROUPS = ['Start', 'Components', 'Grid'] as const;

/** Applies a choice of light or dark before anything is drawn, so that it does not flash. */
const SCHEME = `try{document.querySelector('meta[name="color-scheme"]').content=localStorage.getItem('color-scheme')??'light dark'}catch{}`;

const attribute = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

function navigation(current: string): string {
  const groups = GROUPS.map((group) => {
    const links = pages
      .filter((page) => page.group === group)
      .map(
        (page) =>
          `<li><a href="${url(page.url)}"${page.url === current ? ' aria-current="page"' : ''}>${page.short ?? page.title}</a></li>`,
      );
    return `<h2>${group}</h2><ul>${links.join('')}</ul>`;
  });
  return `<nav id="site-nav" popover aria-label="Site">${groups.join('')}</nav>`;
}

interface Shell {
  title: string;
  summary: string;
  current: string;
  kind: 'home' | 'page';
  /** Leaves the tokens as they come, and not as the site's theme has them. */
  plain?: boolean;
  main: string;
}

export async function shell({
  title,
  summary,
  current,
  kind,
  plain,
  main,
}: Shell): Promise<string> {
  const body = await serverRender(`
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <button class="menu" type="button" popovertarget="site-nav">Menu</button>
  <a class="brand" href="${url('/')}"><img src="${url('/assets/logo.svg')}" alt="" width="28" height="28">Lime Soda</a>
  <a href="${REPOSITORY}">GitHub</a>
  <docs-scheme></docs-scheme>
</header>
<div class="${kind}">
${navigation(current)}
${main}
</div>`);

  return `<!doctype html>
<html lang="en"${plain ? ' data-theme="default"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light dark">
<script>${SCHEME}</script>
<title>${title}</title>
<meta name="description" content="${attribute(summary)}">
<link rel="icon" href="${url('/assets/logo.svg')}">
<link rel="preload" href="${url('/assets/site.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${url('/assets/site.css')}">
<script type="module" src="${url('/assets/site.js')}"></script>
</head>
<body>${body}</body>
</html>
`;
}

const exchange = ({ features }: NonNullable<Page['demo']>) =>
  `<docs-exchange features="${features}"></docs-exchange>`;

/** What a component looks like, in both modes at once. */
const specimen = (content: string) => `<div class="specimen">
<div class="light">${content}</div>
<div class="dark">${content}</div>
</div>`;

const contents = (headings: readonly Heading[]) =>
  headings.length < 2
    ? ''
    : `<nav class="contents" aria-label="On this page"><h2>On this page</h2><ul>${headings
        .map(({ id, text }) => `<li><a href="#${id}">${text}</a></li>`)
        .join('')}</ul></nav>`;

export async function docPage(page: Page): Promise<string> {
  const { lead, rest, headings, summary } = renderPage(page);
  const isTokens = page.url === '/tokens/';
  if (isTokens) headings.unshift({ id: 'palette', text: 'Palette' });
  return shell({
    title: `${page.title} | Lime Soda`,
    summary,
    current: page.url,
    kind: 'page',
    plain: isTokens,
    main: `<main id="main" tabindex="-1">
<article>
<h1>${page.title}</h1>
${page.package ? `<p class="package"><code>${page.package}</code></p>` : ''}
<div class="lead">${lead}</div>
${page.specimen ? specimen(readFileSync(page.specimen, 'utf8')) : ''}
${page.demo ? exchange(page.demo) : ''}
${isTokens ? palette() : ''}
${rest}
<footer><a href="${sourceUrl(page)}">See the source of this page on GitHub</a></footer>
</article>
${contents(headings)}
</main>`,
  });
}
