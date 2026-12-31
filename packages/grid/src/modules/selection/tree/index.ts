export { TreeSelectionModule } from './tree-selection-module.js';
export type { TreeSelectionModuleOptions, TreeSelectionScope } from './tree-selection-module.js';

import type { TreeSelectionModuleOptions } from './tree-selection-module.js';

declare module '../../../index.js' {
  interface GridOptions<TData> {
    /** What selecting a parent selects. Required by the tree selection module. */
    treeSelection?: TreeSelectionModuleOptions<TData>;
  }
}
