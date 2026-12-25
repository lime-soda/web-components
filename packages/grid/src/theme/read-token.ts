import type { CSSResult } from 'lit';

/**
 * The custom property behind a token's export, which is `var(--name)`.
 *
 * For the places CSS does not reach: a value read from script, or one the grid
 * sets itself. The name still comes from the export, so a renamed token is a
 * compile error here as it is in a stylesheet.
 */
export const propertyOf = (token: CSSResult): string => token.cssText.slice('var('.length, -1);
