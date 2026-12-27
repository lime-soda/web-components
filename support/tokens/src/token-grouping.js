import StyleDictionary from 'style-dictionary';
import { transforms } from 'style-dictionary/enums';

/**
 * The custom property for a token.
 *
 * The name the build gave it, and not one worked out again from its path, so an
 * export always matches what `props` declares.
 */
const cssVarFor = (token) => `--${token.name}`;

/**
 * Groups tokens by path segments for structured exports
 * Separates single-level tokens from grouped tokens
 */
export function groupTokensByPath(tokens, options) {
  const groups = {};
  const singleLevelTokens = {};

  tokens.forEach((token) => {
    const [, groupKey, ...rest] = token.path;
    if (!groupKey) return;

    if (rest.length === 0) {
      singleLevelTokens[groupKey] = {
        cssVar: cssVarFor(token),
        token,
      };
      return;
    }

    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }

    const propName = StyleDictionary.hooks.transforms[transforms.nameCamel].transform(
      { path: rest },
      options,
    );
    groups[groupKey].push({
      propName,
      cssVar: cssVarFor(token),
      token,
    });
  });

  return { groups, singleLevelTokens };
}
