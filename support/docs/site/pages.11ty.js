import { docPage } from '../lib/layout.ts';
import { pages } from '../lib/pages.ts';

/** A page for each of the files in `lib/pages.ts`. */
export default class {
  data() {
    return {
      list: pages,
      pagination: { data: 'list', size: 1, alias: 'page_' },
      permalink: ({ page_ }) => `${page_.url}index.html`,
    };
  }

  render({ page_ }) {
    return docPage(page_);
  }
}
