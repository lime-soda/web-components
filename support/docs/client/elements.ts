/**
 * Every element a page can have in its HTML, on the server and in the browser.
 *
 * The grid is not here. It draws nothing until it can measure itself, so a page that
 * shows one loads it when it gets to the browser.
 */
import '@lime-soda/button/define';
import '@lime-soda/checkbox/define';
import '@lime-soda/icon-button/define';
import '@lime-soda/icon/define';
import '@lime-soda/input/define';
import { registerIcons } from '@lime-soda/icon';
import { svg } from 'lit';
import { DocsExample } from './example.ts';
import { DocsScheme } from './scheme.ts';

registerIcons({
  sun: svg`<circle cx="8" cy="8" r="3" /><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M13 3l-1 1M4 12l-1 1" />`,
  moon: svg`<path d="M13.5 9.5A6 6 0 0 1 6.5 2.5a6 6 0 1 0 7 7Z" />`,
});

const own = { 'docs-example': DocsExample, 'docs-scheme': DocsScheme };
for (const [name, element] of Object.entries(own)) {
  if (!customElements.get(name)) customElements.define(name, element);
}
