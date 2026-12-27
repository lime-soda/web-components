import type { GridApi } from '../../api/types.js';

export { TreeModule } from './tree-module.js';
export type { TreeModuleOptions } from './tree-module.js';
export { TreeIndex } from './tree-index.js';
export type { TreeIndexOptions } from './tree-index.js';

import type { TreeModuleOptions } from './tree-module.js';

/**
 * Importing this module makes its methods appear on the grid's api. Without the
 * import they do not exist, and do not type-check.
 */
declare module '../../index.js' {
  interface GridState {
    /** The ids of the expanded rows. */
    tree?: string[];
  }

  interface GridApi<TData> {
    /** The tree settings. */
    getTree(): Readonly<TreeModuleOptions<TData>>;
    /** Replaces the settings, as `tree` in the grid options does. */
    setTree(options: TreeModuleOptions<TData>): void;
    /** Whether a row is expanded. */
    isExpanded(id: string): boolean;
    /** Expands or collapses a row. */
    setExpanded(id: string, expanded: boolean): void;
    /** Expands a collapsed row, and collapses an expanded one. */
    toggleExpanded(id: string): void;
    /** Expands every row that has children. */
    expandAll(): void;
    /** Collapses every row. */
    collapseAll(): void;
    /** Ancestor ids from root down to the row's parent. */
    getPath(id: string): readonly string[];
  }
}

/** The detail of `ls-grid-expansion-changed`. */
export interface ExpansionChangedDetail {
  /** Rows whose expansion was requested to change. */
  ids: readonly string[];
  /** Every currently expanded row. */
  expanded: readonly string[];
}

export type { GridApi };

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** How rows relate, and which start open. Required by the tree module. */
    tree?: TreeModuleOptions<TData>;
  }
}

declare module '../../index.js' {
  interface GridEventMap {
    'ls-grid-expansion-changed': CustomEvent<ExpansionChangedDetail>;
  }
}
