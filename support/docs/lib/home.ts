import { readFileSync } from 'node:fs';
import path from 'node:path';
import { flavourCss, flavours } from './flavours.ts';
import { shell } from './layout.ts';
import { highlight } from './markdown.ts';
import { REPOSITORY, ROOT, pages, url } from './pages.ts';

/** Code that is type-checked with the site, so that what the page says to write compiles. */
const sample = (name: string) =>
  highlight(readFileSync(path.join(import.meta.dirname, '../samples', `${name}.ts`), 'utf8'), 'ts');

const link = (text: string, to: string) => `<a href="${url(to)}">${text}</a>`;

/** What to do with the grid at the top, and the page that says more. */
const TRY = [
  ['Sort it', '/grid/sorting/', 'Click a heading. Shift-click another to sort by both.'],
  ['Filter it', '/grid/filtering/', 'Type “otter” to see what Fizzy Otter makes.'],
  ['Select a whole kind', '/grid/selection/', 'Tick Colas, and every cola is ticked with it.'],
  ['Change a price', '/grid/editing/', 'Double-click one under Last, type, and press Enter.'],
  ['Take it with you', '/grid/clipboard/', 'Copy what you ticked and paste it into a spreadsheet.'],
  ['Put the mouse down', '/grid/accessibility/', 'The arrow keys reach every cell and control.'],
] as const;

/** The logo's glass, in the page so that it can be seen through, and with no white edge. */
const glass = (() => {
  const file = path.join(ROOT, 'support/brand/logo-sticker.svg');
  const [before, after, ...rest] = readFileSync(file, 'utf8').split(
    /(?:<path [^>]*stroke-width="(?:50|94)"[^>]*\/>|<circle [^>]*r="(?:50|41)\.0" fill="#fff"\/>){4}/,
  );
  if (after === undefined || rest.length > 0)
    throw new Error(`${file} has no white edge to remove`);
  return `${before}${after}`.replace('<svg ', '<svg class="drink" aria-hidden="true" ');
})();

/** A bubble as the logo draws them, for the others to copy. */
const BUBBLE = `<svg class="copies" width="0" height="0" aria-hidden="true"><symbol id="bubble" viewBox="0 0 40 40">
<circle cx="20" cy="20" r="17" /><path d="M10 20A10 10 0 0 1 20 10" />
</symbol></svg>`;

/** Bubbles in a section: how far across and up, in percent, and how wide, in rem. */
const bubbles = (...all: readonly (readonly [across: number, up: number, size: number])[]) =>
  all
    .map(
      ([across, up, size]) =>
        `<svg class="bubble" style="--size: ${size}rem; left: ${across}%; bottom: ${up}%" aria-hidden="true"><use href="#bubble"/></svg>`,
    )
    .join('');

/** The bubbles along the top of the soda: how far across and how wide, for 320 pixels of it. */
const FOAM = [
  [0, 18],
  [26, 12],
  [50, 20],
  [80, 14],
  [104, 11],
  [126, 18],
  [157, 24],
  [191, 14],
  [215, 17],
  [243, 12],
  [267, 20],
  [298, 14],
  [320, 18],
] as const;

const foam = (id: string) => `<svg class="foam" aria-hidden="true">
<pattern id="${id}" width="320" height="40" patternUnits="userSpaceOnUse">
${FOAM.map(([x, radius]) => `<circle cx="${x}" cy="40" r="${radius}"/>`).join('')}
<circle cx="38" cy="13" r="4"/><circle cx="141" cy="10" r="5"/><circle cx="228" cy="15" r="3.5"/><circle cx="284" cy="9" r="4.5"/>
</pattern><rect width="100%" height="40" fill="url(#${id})"/></svg>`;

const hero = () => `<section class="hero">
${BUBBLE}${foam('surface')}${bubbles([1.5, 22, 2.25], [4.5, 9, 1.25], [95, 27, 1.5], [96, 10, 2.75])}
<div class="pitch">
<div>
<h1>A data grid that keeps its fizz</h1>
<p>Lime Soda is a set of web components for screens full of numbers: a grid that keeps up with a live market, and the controls to go around it. They work in plain HTML and in any framework.</p>
<p class="actions"><a class="press" href="#set-up">Get started</a>${link('Read about the grid', '/grid/')}</p>
</div>
${glass}
</div>
<div class="window">
<docs-exchange features="tree sort filter selection edit clipboard layouts flash bestseller" kinds="18" drinks="360"></docs-exchange>
</div>
</section>`;

const tryIt = () => `<section class="try" aria-labelledby="try">
<h2 id="try">It’s all live, so have a go</h2>
<ul>${TRY.map(([what, to, how]) => `<li><h3>${link(what, to)}</h3><p>${how}</p></li>`).join('')}</ul>
${bubbles([74, 12, 4], [80, 52, 2], [84, 24, 1.25], [87, 66, 3.25], [91, 14, 2.25], [95, 46, 5], [97, 84, 1.5])}
</section>`;

const setUp = () => `<section class="set-up" aria-labelledby="set-up">
<h2 id="set-up" tabindex="-1">Pour your first grid</h2>
<ol>
<li><div><h3>Install it</h3><p>The grid, and the tokens its colours and sizes come from.</p></div>${highlight('npm install @lime-soda/grid @lime-soda/tokens', 'sh')}</li>
<li><div><h3>Give it a place</h3><p>It fills the height it is given, and has none of its own.</p></div>${highlight('<ls-grid style="height: 400px"></ls-grid>', 'html')}</li>
<li><div><h3>Fill it up</h3><p>Columns and modules go in <code>gridOptions</code>, and your data in <code>rowData</code>. A feature is a module, so you download only what you use.</p><p>${link('Getting started', '/getting-started/')} has the other components, light and dark, and forms.</p></div>${sample('first-grid')}</li>
</ol>
</section>`;

const flavour = () => `<section class="flavours" aria-labelledby="flavours">
<style>${flavours
  .map(
    (
      each,
    ) => `.flavours:has([value='${each.id}']:checked) { --drink: light-dark(${each.drink.join(', ')}); }
${flavourCss(each, `.flavours:has([value='${each.id}']:checked) .order`)}`,
  )
  .join('\n')}
${flavours
  .map(({ id }) => `.flavours:has([value='${id}']:checked) [data-flavour='${id}']`)
  .join(', ')} { display: block; }</style>
<div>
<h2 id="flavours">Pick a flavour</h2>
<p>Every colour, size and font is a CSS custom property. Change a few and every component inside follows, in light and in dark. There is no theme to build.</p>
<fieldset>
<legend>Flavour</legend>
${flavours
  .map(
    ({ id, name, light, dark }, index) =>
      `<label style="--flavour: light-dark(${light}, ${dark})"><input type="radio" name="flavour" value="${id}"${index === 1 ? ' checked' : ''}>${name}</label>`,
  )
  .join('')}
</fieldset>
<p>${link('See all the tokens', '/tokens/')}</p>
</div>
<docs-example class="order">
<form>
<label>Drink <ls-input name="drink" value="Dizzy Goose Cherryade"></ls-input></label>
<label>Cans <ls-input name="cans" type="number" value="24"></ls-input></label>
<label><ls-checkbox name="ice" value="yes" checked></ls-checkbox> With ice</label>
<ls-button type="submit">Place the order</ls-button>
</form>
<div slot="code">${flavours
  .map((each) => `<div data-flavour="${each.id}">${highlight(flavourCss(each), 'css')}</div>`)
  .join('')}</div>
</docs-example>
${bubbles([2, 6, 3], [6.5, 3, 1.25], [33, 88, 1.5], [36, 4, 2.25], [96, 90, 2])}
</section>`;

const yours = () => `<section class="yours" aria-labelledby="yours">
<div>
<h2 id="yours">Add your own ingredients</h2>
<p>The grid does the basics and stops there. What makes it yours is a module you write, and a module can do anything the built-in ones do.</p>
<p>This one is in the grid at the top of the page. Look for the stars.</p>
<p>${link('Write a module', '/grid/writing-a-module/')}</p>
</div>
${sample('bestseller')}
</section>`;

const footer = () => `<footer class="dregs">
${foam('dregs')}
<p>${[
  link('Getting started', '/getting-started/'),
  link('Components', pages.find(({ group }) => group === 'Components')!.url),
  link('Grid', '/grid/'),
  link('Design tokens', '/tokens/'),
  `<a href="${REPOSITORY}">GitHub</a>`,
].join('')}</p>
<p>Free to use under the MIT licence. The drinks are made up.</p>
</footer>`;

export async function homePage(): Promise<string> {
  return shell({
    title: 'Lime Soda',
    summary: 'Web components for dense, data-heavy screens.',
    current: '/',
    kind: 'home',
    main: `<main id="main" tabindex="-1">
${hero()}
${tryIt()}
${setUp()}
${flavour()}
${yours()}
</main>
${footer()}`,
  });
}
