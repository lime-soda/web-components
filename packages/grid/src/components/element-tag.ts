import { unsafeStatic } from 'lit/static-html.js';

type StaticTag = ReturnType<typeof unsafeStatic>;

const tags = new Map<string, StaticTag>();

/**
 * A tag name as part of a static template, for an element a column names.
 *
 * Kept, as a template is cached by its tag and another would be a new template.
 */
export function elementTag(name: string, option: string): StaticTag {
  let tag = tags.get(name);
  if (!tag) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(name)) {
      throw new Error(`"${name}" is not a valid custom element name for ${option}.`);
    }
    tag = unsafeStatic(name);
    tags.set(name, tag);
  }
  return tag;
}
