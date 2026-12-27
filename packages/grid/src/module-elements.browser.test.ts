import { Checkbox } from '@lime-soda/checkbox';
import { expect, it } from 'vite-plus/test';
import './layouts.js';
import { EditModule } from './modules/edit/index.js';
import { SelectionModule } from './modules/selection/index.js';
import { SortModule } from './modules/sort/index.js';
import { TreeModule } from './modules/tree/index.js';

/** An application's own, which it registers before any grid needs one. */
class OwnCheckbox extends Checkbox {}

// A file of its own, because a name cannot be taken back out of the registry.
it('registers what a module draws when a grid uses it, after the application', async () => {
  const modules = [new EditModule(), new SelectionModule(), new SortModule(), new TreeModule()];
  const drawn = ['ls-icon', 'ls-checkbox', 'ls-input', 'ls-grid-text-editor'];
  expect(drawn.filter((name) => customElements.get(name))).toEqual([]);

  customElements.define('ls-checkbox', OwnCheckbox);
  const grid = document.createElement('ls-grid');
  grid.gridOptions = {
    modules,
    columns: [{ field: 'name' }],
    getRowId: () => 'a',
    tree: { getParentId: () => undefined },
  };
  grid.rowData = [{ name: 'A' }];
  document.body.append(grid);
  await grid.updateComplete;

  expect(drawn.filter((name) => !customElements.get(name))).toEqual([]);
  expect(customElements.get('ls-checkbox')).toBe(OwnCheckbox);
  grid.remove();
});
