export { ClipboardModule } from './clipboard-module.js';
export type { ClipboardModuleOptions, ExportOptions } from './clipboard-module.js';

import type { ClipboardModuleOptions, ExportOptions } from './clipboard-module.js';

/** Copying and exporting from code, as `api.clipboard`. */
export interface ClipboardApi {
  /** Writes to the system clipboard. False when the clipboard refused. */
  copy(options?: ExportOptions): Promise<boolean>;
  /** The grid as comma-separated text, formatted as it appears on screen. */
  toCsv(options?: ExportOptions): string;
  /** The same, tab-separated, which is what a spreadsheet pastes. */
  toTsv(options?: ExportOptions): string;
}

/** The detail of `ls-grid-copy-failed`. */
export interface CopyFailedDetail {
  /** What was to be copied, to offer some other way. */
  text: string;
}

/** What importing this module adds. Without the import it does not exist, and does not type-check. */
declare module '../../index.js' {
  interface GridApi<TData> {
    /** Copying and exporting from code. */
    readonly clipboard: ClipboardApi;
  }

  interface GridOptions<TData> {
    /** What copying does. */
    clipboard?: ClipboardModuleOptions;
  }

  interface GridEventMap {
    'ls-grid-copy-failed': CustomEvent<CopyFailedDetail>;
  }
}
