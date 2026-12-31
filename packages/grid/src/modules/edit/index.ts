export { EditModule } from './edit-module.js';
export type {
  CellEditDetail,
  CellEditRefusedDetail,
  CellEditStoppedDetail,
  CellValueChangedDetail,
  EditableParams,
  EditingCell,
  EditModuleOptions,
  ValueSetterParams,
} from './edit-module.js';
export { CellEditorElement } from './cell-editor-element.js';

import { EDIT_EVENTS } from './edit-module.js';
import type {
  CellEditDetail,
  CellEditRefusedDetail,
  CellEditStoppedDetail,
  CellValueChangedDetail,
  EditModuleOptions,
  EditableParams,
  EditingCell,
  ValueSetterParams,
} from './edit-module.js';

/** Editing from code, as `api.edit`. */
export interface EditApi {
  /** Opens an editor. Returns false when the cell cannot be edited. */
  start(rowId: string, colId: string): boolean;
  /** Closes the open editor, writing its value unless `commit` is false. */
  stop(commit?: boolean): void;
  /** The cell being edited, or null. */
  getCell(): EditingCell | null;
}

/** Column options this module adds. They exist only when it is imported. */
declare module '../../index.js' {
  interface ColumnDef<TData, TValue> {
    /**
     * Whether this column's cells can be edited.
     *
     * A predicate for the common case that only some rows are editable — a
     * group heading holds no value of its own, and a closed trade is history.
     */
    editable?: boolean | ((params: EditableParams<TData>) => boolean);
    /** Custom element name for the editor. Defaults to the value type's. */
    cellEditor?: string;
    /**
     * Produces the updated row from an edited value.
     *
     * Needed whenever the value is not simply the field: a column with a
     * `valueGetter` has no field to write back to, and a value split across
     * two properties has to be recombined. Returning undefined refuses the
     * value.
     */
    valueSetter?: (params: ValueSetterParams<TData, TValue>) => TData | undefined;
  }
}

declare module '../../index.js' {
  interface GridApi<TData> {
    /** Editing from code. */
    readonly edit: EditApi;
  }
}

declare module '../../index.js' {
  interface GridEventMap {
    [EDIT_EVENTS.EDIT_STARTED]: CustomEvent<CellEditDetail>;
    [EDIT_EVENTS.EDIT_STOPPED]: CustomEvent<CellEditStoppedDetail>;
    [EDIT_EVENTS.EDIT_REFUSED]: CustomEvent<CellEditRefusedDetail>;
    [EDIT_EVENTS.VALUE_CHANGED]: CustomEvent<CellValueChangedDetail>;
  }
}

declare module '../../index.js' {
  interface GridOptions<TData> {
    /** Which cells can be edited, and what opens an editor. */
    edit?: EditModuleOptions;
  }
}
