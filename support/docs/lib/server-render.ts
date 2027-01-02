import { render } from '@lit-labs/ssr';
import { collectResult } from '@lit-labs/ssr/lib/render-result.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import '../client/elements.ts';

/**
 * Draws every element in a piece of HTML, so that the page arrives with each one's shadow
 * root in it. The browser shows them before any script has run, and then Lit takes over
 * what is there.
 */
export const serverRender = async (html: string): Promise<string> =>
  collectResult(render(unsafeHTML(html)));
