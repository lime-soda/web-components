import { existsSync, globSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** The top of the repository. */
export const ROOT = path.resolve(import.meta.dirname, '../../..');

/** What the live grid on a page is given. See `client/exchange.ts`. */
export interface Demo {
  /** The features to add, by name. */
  features: string;
  layout?: 'stack';
}

export interface Page {
  /** The Markdown it is made from, from the top of the repository. */
  source: string;
  url: string;
  title: string;
  /** What the navigation calls it, if not its title. */
  short?: string;
  group: 'Start' | 'Components' | 'Grid';
  /** The package to install, for a page that is about one. */
  package?: string;
  /** The file of HTML to show at the top, in light and in dark. */
  specimen?: string;
  demo?: Demo;
}

const sentenceCase = (name: string) =>
  (name.charAt(0).toUpperCase() + name.slice(1)).replaceAll('-', ' ');

/** Every component with a README, so that a new one has a page without being added here. */
const components = globSync('packages/*/README.md', { cwd: ROOT })
  .map((source) => path.basename(path.dirname(source)))
  .filter((name) => name !== 'grid')
  .sort()
  .map((name): Page => {
    const specimen = path.join(import.meta.dirname, '../specimens', `${name}.html`);
    return {
      source: `packages/${name}/README.md`,
      url: `/components/${name}/`,
      title: sentenceCase(name),
      group: 'Components',
      package: `@lime-soda/${name}`,
      ...(existsSync(specimen) && { specimen }),
    };
  });

/** The grid's pages, in the order to read them, and the demo that goes with each. */
const GRID: readonly [file: string, demo?: Demo][] = [
  ['columns'],
  ['rows', { features: 'flash' }],
  ['layouts', { features: 'tree layouts' }],
  ['modules'],
  ['sorting', { features: 'sort' }],
  ['filtering', { features: 'filter' }],
  ['selection', { features: 'selection' }],
  ['tree', { features: 'tree' }],
  ['editing', { features: 'edit' }],
  ['clipboard', { features: 'selection clipboard' }],
  ['cell-flash', { features: 'flash' }],
  ['accessibility'],
  ['theming'],
  ['writing-a-module'],
  ['api'],
];

function heading(source: string): string {
  const found = /^# (.+)$/m.exec(readFileSync(path.join(ROOT, source), 'utf8'));
  if (!found) throw new Error(`${source} has no heading to name its page with`);
  return found[1]!;
}

function gridPages(): Page[] {
  const listed = new Set(GRID.map(([name]) => name));
  for (const file of globSync('packages/grid/docs/*.md', { cwd: ROOT })) {
    const name = path.basename(file, '.md');
    if (!listed.has(name)) throw new Error(`${file} is not in the list of grid pages in pages.ts`);
  }
  return GRID.map(([name, demo]) => {
    const source = `packages/grid/docs/${name}.md`;
    return {
      source,
      url: `/grid/${name}/`,
      title: heading(source),
      group: 'Grid',
      ...(demo && { demo }),
    };
  });
}

/** Every page but the first, in the order the navigation has them. */
export const pages: readonly Page[] = [
  {
    source: 'support/docs/content/getting-started.md',
    url: '/getting-started/',
    title: 'Getting started',
    group: 'Start',
  },
  {
    source: 'support/tokens/README.md',
    url: '/tokens/',
    title: 'Design tokens',
    group: 'Start',
    package: '@lime-soda/tokens',
  },
  ...components,
  {
    source: 'packages/grid/README.md',
    url: '/grid/',
    title: 'Grid',
    short: 'Overview',
    group: 'Grid',
    package: '@lime-soda/grid',
    demo: { features: 'tree sort selection flash' },
  },
  ...gridPages(),
];

/** Where the site is served from, for a host that puts it in a folder. */
const BASE = (process.env['DOCS_BASE'] ?? '/').replace(/\/?$/, '/');

export const url = (to: string) => BASE + to.replace(/^\//, '');

const REPOSITORY = 'https://github.com/lime-soda/web-components';

/**
 * Where a link in a source file goes on the site.
 *
 * The files link to each other as files, so that they work on GitHub too. A file with
 * no page is linked to there, and one that does not exist fails the build.
 */
export function resolveLink(href: string, source: string): string {
  if (/^(#|[a-z]+:)/.test(href)) return href;
  const [file = '', anchor] = href.split('#');
  const target = path.posix.join(path.posix.dirname(source), file).replace(/\/$/, '');
  const page = pages.find((each) => [target, `${target}/README.md`].includes(each.source));
  const hash = anchor ? `#${anchor}` : '';
  if (page) return url(page.url) + hash;
  if (!existsSync(path.join(ROOT, target))) {
    throw new Error(`${source} links to ${href}, which does not exist`);
  }
  return `${REPOSITORY}/blob/main/${target}${hash}`;
}

export const sourceUrl = (page: Page) => `${REPOSITORY}/blob/main/${page.source}`;
