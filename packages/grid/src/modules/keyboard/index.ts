export { KeyboardModule } from './keyboard-module.js';
export type { KeyboardModuleOptions, SkipRowParams } from './keyboard-module.js';
export type { CellPosition, FocusEdge } from '../../controller/focus-controller.js';

import type { KeyboardModuleOptions } from './keyboard-module.js';

declare module '../../controller/grid-controller.js' {
  interface GridOptions<TData> {
    /** How the keyboard moves between cells. */
    keyboard?: KeyboardModuleOptions<TData>;
  }
}

declare module '../../api/types.js' {
  interface GridApi<TData> {
    getKeyboard(): Readonly<KeyboardModuleOptions<TData>>;
    /** Replaces the settings, as `keyboard` in the grid options does. */
    setKeyboard(options: KeyboardModuleOptions<TData>): void;
  }
}
