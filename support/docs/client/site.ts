// First, and before Lit: it teaches Lit to take over what the server has drawn.
import '@lit-labs/ssr-client/lit-element-hydrate-support.js';
import '@lime-soda/tokens/variables.css';
import './theme.css';
import './site.css';
import './elements.ts';

// The grid is a page's largest download, so only a page that shows one has it.
if (document.querySelector('docs-exchange')) void import('./exchange.ts');
