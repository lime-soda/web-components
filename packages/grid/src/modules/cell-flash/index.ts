export { CellFlashModule } from './cell-flash-module.js';
export type { CellFlashModuleOptions, FlashDirection } from './cell-flash-module.js';

import type { CellFlashModuleOptions } from './cell-flash-module.js';

/** Column options this module adds. They exist only when it is imported. */
declare module '../../columns/types.js' {
  interface ColumnDef<TData, TValue> {
    /** Set false to stop this column flashing. Useful when a renderer animates itself. */
    enableCellFlash?: boolean;
  }
}

declare module '../../controller/grid-controller.js' {
  interface GridOptions<TData> {
    /** How cells flash when their value changes. */
    cellFlash?: CellFlashModuleOptions;
  }
}

declare module '../../api/types.js' {
  interface GridApi<TData> {
    getCellFlash(): Readonly<CellFlashModuleOptions>;
    /** Replaces the settings, as `cellFlash` in the grid options does. */
    setCellFlash(options: CellFlashModuleOptions): void;
  }
}
