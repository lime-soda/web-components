import { readFileSync } from 'node:fs';
import path from 'node:path';
import { flavourCss, flavours } from './flavours.ts';
import { shell } from './layout.ts';
import { highlight } from './markdown.ts';
import { REPOSITORY, pages, url } from './pages.ts';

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

/** Bubbles as the logo draws them: across, down and radius, out of 100 by 60. */
const BUBBLES = [
  [8, 50, 4],
  [17, 38, 2.2],
  [24, 52, 1.6],
  [30, 22, 3],
  [41, 44, 2],
  [52, 12, 1.6],
  [58, 34, 4.4],
  [70, 50, 2.4],
  [74, 18, 2.2],
  [86, 36, 3.2],
  [93, 10, 1.8],
] as const;

const bubbles = `<svg class="bubbles" viewBox="0 0 100 60" aria-hidden="true">${BUBBLES.map(
  ([x, y, radius]) => `<circle cx="${x}" cy="${y}" r="${radius}"/>`,
).join('')}</svg>`;

const hero = () => `<section class="hero">
<div class="pitch">
<div>
<h1>A data grid that keeps its fizz</h1>
<p>Lime Soda is a set of web components for screens full of numbers: a grid that keeps up with a live market, and the controls to go around it. They work in plain HTML and in any framework.</p>
<p class="actions"><a class="press" href="#set-up">Get started</a>${link('Read about the grid', '/grid/')}</p>
</div>
<img src="${url('/assets/logo-sticker.svg')}" alt="" width="512" height="512">
</div>
<div class="glass">
<docs-exchange features="tree sort filter selection edit clipboard layouts flash bestseller" kinds="18" drinks="360"></docs-exchange>
</div>
</section>`;

const tryIt = () => `<section class="try" aria-labelledby="try">
<h2 id="try">It’s all live, so have a go</h2>
<ul>${TRY.map(([what, to, how]) => `<li><h3>${link(what, to)}</h3><p>${how}</p></li>`).join('')}</ul>
${bubbles}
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
  .map((each) => flavourCss(each, `.flavours:has([value='${each.id}']:checked) .order`))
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
