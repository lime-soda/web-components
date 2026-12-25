export { TreeSelectionModule } from './tree-selection-module.js';
export type { TreeSelectionModuleOptions } from './tree-selection-module.js';

import type { TreeSelectionModuleOptions } from './tree-selection-module.js';

declare module '../../../controller/grid-controller.js' {
  interface GridOptions<TData> {
    /** What selecting a parent selects. Required by the tree selection module. */
    treeSelection?: TreeSelectionModuleOptions<TData>;
  }
}

declare module '../../../api/types.js' {
  interface GridApi<TData> {
    getTreeSelection(): Readonly<TreeSelectionModuleOptions<TData>>;
    /** Replaces the settings, as `treeSelection` in the grid options does. */
    setTreeSelection(options: TreeSelectionModuleOptions<TData>): void;
  }
}
