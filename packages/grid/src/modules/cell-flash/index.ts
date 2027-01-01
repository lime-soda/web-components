export { CellFlashModule } from './cell-flash-module.js';
export type { CellFlashModuleOptions, FlashDirection } from './cell-flash-module.js';

import type { CellFlashModuleOptions } from './cell-flash-module.js';

/** What importing this module adds. Without the import it does not exist, and does not type-check. */
declare module '../../index.js' {
  interface ColumnDef<TData, TValue> {
    /** Set false to stop this column flashing. Useful when a renderer animates itself. */
    enableCellFlash?: boolean;
  }

  interface GridOptions<TData> {
    /** How cells flash when their value changes. */
    cellFlash?: CellFlashModuleOptions;
  }
}
