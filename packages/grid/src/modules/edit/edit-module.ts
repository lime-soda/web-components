import * as tokens from '@lime-soda/tokens/grid';
import { type TemplateResult, css } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { literal, html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { getCellValue } from '../../columns/resolve-columns.js';
import type { ColumnValueType, ResolvedColumn } from '../../columns/types.js';
import { isRepeat } from '../../layout/is-repeat.js';
import type { RowNode } from '../../store/types.js';
import type { CellContext, CellDecoration, GridModule, ModuleContext } from '../types.js';
import { defineEditors } from './editors.js';
import type { CellEditorElement } from './cell-editor-element.js';

/**
 * Which cell is open.
 *
 * Identified by store row rather than by display row: an edit has to survive a
 * re-projection — a tick arriving mid-edit re-runs nothing, but a sort or a
 * filter does — and a repeated ancestor is one row appearing twice, which
 * should not be two separately editable things.
 */
export interface EditingCell {
  readonly rowId: string;
  readonly colId: string;
}

export interface CellEditDetail {
  readonly rowId: string;
  readonly colId: string;
}

export interface CellEditStoppedDetail extends CellEditDetail {
  /** Whether it was saved, rather than discarded or refused. */
  readonly committed: boolean;
}

export interface CellEditRefusedDetail extends CellEditDetail {
  /** What was refused. Undefined when it could not be read. */
  readonly value: unknown;
  /** `unreadable` is text that is not a number or a date. `refused` is the `valueSetter`'s answer. */
  readonly reason: 'unreadable' | 'refused';
}

export interface CellValueChangedDetail<TData = unknown> extends CellEditDetail {
  readonly oldValue: unknown;
  readonly newValue: unknown;
  readonly data: TData;
}

export const EDIT_EVENTS = {
  EDIT_STARTED: 'ls-grid-cell-edit-started',
  EDIT_STOPPED: 'ls-grid-cell-edit-stopped',
  EDIT_REFUSED: 'ls-grid-cell-edit-refused',
  VALUE_CHANGED: 'ls-grid-cell-value-changed',
} as const;

export interface EditableParams<TData = unknown> {
  readonly data: TData;
  readonly node: RowNode<TData>;
  readonly column: ResolvedColumn<TData>;
}

export interface ValueSetterParams<TData = unknown, TValue = unknown> {
  readonly value: TValue;
  readonly data: TData;
  readonly node: RowNode<TData>;
  readonly column: ResolvedColumn<TData>;
}

export interface EditModuleOptions {
  /**
   * Whether a cell can be edited when its column does not say.
   *
   * Defaults to false, so a column opts in. An editable-by-default grid turns
   * every stray Enter into a write, and a column showing a computed value has
   * no business accepting one.
   */
  readonly editable?: boolean;
  /** Opens an edit on double click. On by default: the mouse needs a way in. */
  readonly editOnDoubleClick?: boolean;
  /**
   * Opens an edit when a printable character is typed over a focused cell, and
   * seeds the editor with it. On by default, as in every spreadsheet.
   */
  readonly editOnTyping?: boolean;
}

/** What an editor reported: a value, or that there is none to be had. */
type Draft = { readonly value: unknown } | 'unreadable';

/** The editor a value type gets when its column does not name one. */
const DEFAULT_EDITORS: Record<ColumnValueType, string> = {
  text: 'ls-grid-text-editor',
  number: 'ls-grid-number-editor',
  date: 'ls-grid-date-editor',
  boolean: 'ls-grid-boolean-editor',
};

/**
 * Editing a cell in place.
 *
 * The module owns the whole transaction — which cell is open, what the editor
 * has reported, and the write. An editor element is only asked to show a value
 * and say when it changed, which is what lets an application supply its own
 * without learning anything about the store.
 *
 * Committing on blur is the one genuinely contested choice here, and is
 * deliberate: clicking away from a half-typed value and losing it is what
 * people report as a bug. Escape stays the way to discard on purpose.
 *
 * A value that is refused keeps the editor open when a key asked for it to be
 * saved, so it can be put right. Clicking away still closes it, and drops it.
 */
export class EditModule<TData = unknown> implements GridModule<TData> {
  readonly id = 'edit';
  readonly optionKey = 'edit';
  readonly parts = ['cell-editor'];
  readonly styles = css`
    :host([data-editing][aria-invalid][data-focused]) {
      outline-color: ${tokens.focus.colorInvalid};
    }
  `;

  private options: EditModuleOptions = {};
  private ctx: ModuleContext<TData> | undefined;
  private editing: EditingCell | null = null;
  /** What the editor has reported. Undefined until it reports anything at all. */
  private draft: Draft | undefined;
  /** Whether that has been refused, and nothing reported since. */
  private refused = false;
  private initialInput: string | undefined;
  /**
   * The value the open edit started from.
   *
   * Held rather than read again as the cell renders: a price that ticks during
   * an edit would otherwise replace what the reader is halfway through typing.
   */
  private startingValue: unknown;
  /**
   * The cell waiting to be given focus, once it next renders.
   *
   * Closing an editor destroys the element holding focus and the browser hands
   * it to the body, so the reader's place in the grid is gone and Tab starts
   * again from the top of the page. The module has no handle on a cell, so it
   * waits for one to report itself through `onRendered`.
   *
   * Read from the focus controller rather than remembered from the edit,
   * because Enter and Tab move on purpose: restoring the cell that was being
   * edited would drag focus back out of the one they just stepped to.
   */
  private restoreFocusTo: EditingCell | null = null;
  /**
   * Elements already carrying a listener, so each attaches once.
   *
   * Both `onRendered` and a `ref` run on every update, and an element that
   * accumulates a listener per render commits once per render too.
   */
  private readonly wired = new WeakSet<Element>();

  configure(options: EditModuleOptions | undefined): void {
    this.options = options ?? {};
    // An open edit was opened under the old rules. It stays open unless the new
    // ones say its cell cannot be edited.
    if (this.editing && !this.canStillEdit(this.editing)) this.stopEditing(false);
    this.ctx?.requestRender();
  }

  init(ctx: ModuleContext<TData>): void {
    this.ctx = ctx;
    defineEditors();
  }

  destroy(): void {
    this.stopEditing(false);
    this.ctx = undefined;
  }

  // --- what is open ---------------------------------------------------------

  getEditingCell(): EditingCell | null {
    return this.editing;
  }

  startEditing(rowId: string, colId: string, initialInput?: string): boolean {
    const column = this.columnById(colId);
    const node = this.ctx?.pipeline.store.getRowNode(rowId);
    if (!column || !node || !this.isEditable(column, node)) return false;
    // Double-clicking inside the editor asks for this too. Starting again would
    // commit what is there, and leave Escape nothing to go back to.
    if (this.editing?.rowId === rowId && this.editing.colId === colId) return true;

    // Opening a second edit commits the first. Two open editors is not a state
    // to reconcile — which value won would depend on the order clicks arrived.
    if (this.editing) this.stopEditing(true);

    this.editing = { rowId, colId };
    this.draft = undefined;
    this.initialInput = initialInput;
    this.startingValue = getCellValue(column, node);
    this.ctx?.dispatch(EDIT_EVENTS.EDIT_STARTED, { rowId, colId } satisfies CellEditDetail);
    this.ctx?.requestRender();
    return true;
  }

  /** Closes the open edit, writing what the editor reported when committing. */
  stopEditing(commit: boolean): void {
    const editing = this.editing;
    if (!editing) return;

    // Closed first: what is told of the save may open another.
    const { draft, refused } = this;
    this.editing = null;
    this.draft = undefined;
    this.refused = false;
    this.initialInput = undefined;
    this.startingValue = undefined;
    const committed = commit && !refused && this.save(editing, draft);

    this.ctx?.dispatch(EDIT_EVENTS.EDIT_STOPPED, {
      ...editing,
      committed,
    } satisfies CellEditStoppedDetail);
    this.ctx?.requestRender();
  }

  // --- the cell it takes over -----------------------------------------------

  cellContent(ctx: CellContext<TData>): TemplateResult | null {
    if (isRepeat(ctx.row)) return null;
    if (!this.isOpen(ctx)) return null;

    const tag = tagFor(ctx.column.cellEditor ?? DEFAULT_EDITORS[ctx.column.valueType]);
    // The value the edit starts from is the resolved one, before formatting: a
    // formatter exists to make a value readable, and parsing its output back is
    // something no formatter promises is possible.
    return staticHtml`<${tag}
      exportparts="cell-editor"
      .label=${ctx.column.headerName}
      .value=${this.startingValue}
      .initialInput=${this.initialInput}
      .commitValue=${this.report}
      .rejectValue=${this.withdraw}
      .invalid=${this.refused}
      ${ref(this.takeFocus)}
    ></${tag}>`;
  }

  cellDecorator(ctx: CellContext<TData>): CellDecoration | null {
    // An edit opens in the row itself and not in a copy of it, or there would be an
    // editor in each, all of them asking for focus.
    if (isRepeat(ctx.row)) return null;
    if (this.isOpen(ctx)) {
      // Announced, not merely drawn. A cell whose contents have become a text
      // box has to say so, or a reader is told the old value and then types
      // into something nobody mentioned.
      return {
        attributes: { 'data-editing': 'true', ...(this.refused ? { 'aria-invalid': 'true' } : {}) },
      };
    }

    const node = this.ctx?.pipeline.store.getRowNode(ctx.row.rowId);
    if (!node || !this.isEditable(ctx.column, node)) return null;

    return {
      onRendered: (cell) => {
        this.wireDoubleClick(cell, ctx.row.rowId, ctx.column.colId);
        this.restoreFocus(cell, ctx.row.rowId, ctx.column.colId);
      },
    };
  }

  // --- keys -----------------------------------------------------------------

  onKeyDown(event: KeyboardEvent): boolean {
    if (this.editing) return this.handleKeyWhileEditing(event);

    const position = this.ctx?.focus.focused.get();
    if (!position || position.section !== 'body') return false;
    const rowId = this.rowIdOf(position.rowKey);
    if (rowId === undefined) return false;

    if (event.key === 'Enter' || event.key === 'F2') {
      return this.startEditing(rowId, position.colId);
    }

    if (
      (this.options.editOnTyping ?? true) &&
      isPrintable(event) &&
      this.acceptsTyping(position.colId)
    ) {
      return this.startEditing(rowId, position.colId, event.key);
    }

    return false;
  }

  private handleKeyWhileEditing(event: KeyboardEvent): boolean {
    if ((event.key === 'Enter' || event.key === 'Tab') && !this.saveOpen()) return true;

    switch (event.key) {
      case 'Escape':
        this.stopEditing(false);
        this.focusCurrentCell();
        return true;
      case 'Enter':
        this.stopEditing(true);
        // Down a row, as a spreadsheet does, so a column can be filled in
        // without reaching for the mouse.
        this.ctx?.focus.moveRow(1);
        this.focusCurrentCell();
        return true;
      case 'Tab':
        this.stopEditing(true);
        this.ctx?.focus.moveColumn(event.shiftKey ? -1 : 1);
        this.focusCurrentCell();
        return true;
      default:
        // Pressed on the grid with an editor open, so before it has the caret.
        // Claimed, or an arrow would move focus away from the cell being edited.
        return true;
    }
  }

  apiExtension(): Record<string, unknown> {
    return {
      getEdit: () => this.options,
      setEdit: (options: EditModuleOptions) => this.configure(options),
      startEditingCell: (rowId: string, colId: string) => this.startEditing(rowId, colId),
      stopEditing: (commit = true) => this.stopEditing(commit),
      getEditingCell: () => this.getEditingCell(),
    };
  }

  // --- writing --------------------------------------------------------------

  /** Saves the open edit without closing it. False when it is to stay open. */
  private saveOpen(): boolean {
    const { editing, draft } = this;
    if (!editing || this.refused) return false;

    // Forgotten, so that closing the editor does not save it again.
    this.draft = undefined;
    const saved = this.save(editing, draft);
    // Whoever was told of it may have closed this, or opened another.
    if (this.editing !== editing) return false;
    if (saved) return true;

    this.draft = draft;
    this.refused = true;
    this.ctx?.requestRender();
    return false;
  }

  /** Writes what was reported, if anything. False when it was refused, which it announces. */
  private save(editing: EditingCell, draft: Draft | undefined): boolean {
    if (draft === undefined) return true;

    const unreadable = draft === 'unreadable';
    if (!unreadable && this.write(editing, draft.value)) return true;

    this.ctx?.dispatch(EDIT_EVENTS.EDIT_REFUSED, {
      ...editing,
      value: unreadable ? undefined : draft.value,
      reason: unreadable ? 'unreadable' : 'refused',
    } satisfies CellEditRefusedDetail);
    return false;
  }

  /** Puts a value in the row. False when it was refused. */
  private write(editing: EditingCell, value: unknown): boolean {
    const store = this.ctx?.pipeline.store;
    const node = store?.getRowNode(editing.rowId);
    const column = this.columnById(editing.colId);
    // Gone while it was being edited, so there is nothing to put right.
    if (!store || !node || !column) return true;

    const oldValue = getCellValue(column, node);
    // Writing an unchanged value would still emit a change event, and a
    // listener takes that as a reason to act.
    if (Object.is(oldValue, value)) return true;

    const data = column.valueSetter
      ? column.valueSetter({ value, data: node.data, node, column })
      : writePath(node.data, column.field, value);
    if (data === undefined) return false;

    store.applyTransaction({ update: [data] });
    this.ctx?.dispatch(EDIT_EVENTS.VALUE_CHANGED, {
      rowId: editing.rowId,
      colId: editing.colId,
      oldValue,
      newValue: value,
      data,
    } satisfies CellValueChangedDetail<TData>);
    return true;
  }

  // --- plumbing -------------------------------------------------------------

  private isOpen(ctx: CellContext<TData>): boolean {
    const editing = this.editing;
    return (
      editing !== null && ctx.row.rowId === editing.rowId && ctx.column.colId === editing.colId
    );
  }

  private readonly report = (value: unknown): void => this.setDraft({ value });

  private readonly withdraw = (): void => this.setDraft('unreadable');

  private setDraft(draft: Draft): void {
    this.draft = draft;
    // Something else now, so not yet refused.
    if (this.refused) this.ctx?.requestRender();
    this.refused = false;
  }

  /**
   * Keys pressed in the editor stop there, except the three that end an edit.
   *
   * Caught at the editor rather than left to reach the grid. The grid prevents
   * the default of a key a module says it handled, so claiming the rest to keep
   * them from other modules also kept them from the input: nothing typed ever
   * arrived.
   */
  private readonly handleEditorKeyDown = (event: KeyboardEvent): void => {
    event.stopPropagation();
    // Enter is also how an input method accepts what it is composing.
    if (event.isComposing || !ENDS_AN_EDIT.has(event.key)) return;
    event.preventDefault();
    this.handleKeyWhileEditing(event);
  };

  private readonly takeFocus = (element: Element | undefined): void => {
    // Called with undefined when the editor is torn down.
    const editor = element as CellEditorElement | undefined;
    if (!editor) return;

    // After its first render, or there is nothing in the shadow root to focus.
    void editor.updateComplete.then(() => editor.focusEditor());

    if (this.wired.has(editor)) return;
    this.wired.add(editor);
    editor.addEventListener('focusout', this.handleFocusOut);
    editor.addEventListener('keydown', this.handleEditorKeyDown);
    // A click in the editor is not a click on the row, which would select it.
    editor.addEventListener('click', stopPropagation);
  };

  /**
   * Focus leaving the editor commits it.
   *
   * The contested choice, made deliberately: clicking away from a half-typed
   * value and losing it is what people report as a bug, and Escape is still
   * there to discard on purpose.
   *
   * `relatedTarget` is retargeted to the editor's host when focus moves inside
   * its own shadow root, so an editor made of several fields does not commit
   * every time the reader tabs between them.
   */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    const editor = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (next !== null && (next === editor || editor.contains(next))) return;

    // Deferred, because a commit re-renders the cell the browser is in the
    // middle of moving focus out of.
    queueMicrotask(() => {
      if (this.editing) this.stopEditing(true);
    });
  };

  /**
   * Marks wherever the grid's focus now is as needing the caret.
   *
   * Only the keyboard paths ask for this. Focus leaving on its own has already
   * gone somewhere the reader chose — possibly out of the grid entirely — and
   * pulling it back would be taking it from them.
   */
  private focusCurrentCell(): void {
    const position = this.ctx?.focus.focused.get();
    if (!position || position.section !== 'body') return;
    const rowId = this.rowIdOf(position.rowKey);
    if (rowId === undefined) return;
    this.restoreFocusTo = { rowId, colId: position.colId };
    this.ctx?.requestRender();
  }

  /** Hands focus to the cell that asked for it, once and only once. */
  private restoreFocus(cell: HTMLElement, rowId: string, colId: string): void {
    const pending = this.restoreFocusTo;
    if (pending === null || pending.rowId !== rowId || pending.colId !== colId) return;
    this.restoreFocusTo = null;
    cell.focus();
  }

  private wireDoubleClick(cell: HTMLElement, rowId: string, colId: string): void {
    if (this.wired.has(cell)) return;
    this.wired.add(cell);
    cell.addEventListener('dblclick', () => {
      if (this.options.editOnDoubleClick ?? true) this.startEditing(rowId, colId);
    });
  }

  /**
   * Whether typing over a cell should open it.
   *
   * Not for the date editor. A date input is typed into a segment at a time and
   * cannot be handed a first digit, so opening on one would lose it. A checkbox
   * is not typed into at all.
   */
  private acceptsTyping(colId: string): boolean {
    const column = this.columnById(colId);
    if (column?.cellEditor !== undefined) return true;
    return column?.valueType !== 'date' && column?.valueType !== 'boolean';
  }

  private canStillEdit({ rowId, colId }: EditingCell): boolean {
    const column = this.columnById(colId);
    const node = this.ctx?.pipeline.store.getRowNode(rowId);
    return column !== undefined && node !== undefined && this.isEditable(column, node);
  }

  private isEditable(column: ResolvedColumn<TData>, node: RowNode<TData>): boolean {
    const declared = column.editable ?? this.options.editable ?? false;
    return typeof declared === 'function' ? declared({ data: node.data, node, column }) : declared;
  }

  private columnById(colId: string): ResolvedColumn<TData> | undefined {
    return this.ctx?.getColumns().find((column) => column.colId === colId);
  }

  /** A focus position names a display row; the store knows store rows. */
  private rowIdOf(rowKey: string): string | undefined {
    return this.ctx?.pipeline.projector.rows.get().find((row) => row.id === rowKey)?.rowId;
  }
}

/** The keys that close an editor. Every other one is the editor's own. */
const ENDS_AN_EDIT: ReadonlySet<string> = new Set(['Enter', 'Tab', 'Escape']);

const stopPropagation = (event: Event): void => event.stopPropagation();

function isPrintable(event: KeyboardEvent): boolean {
  return (
    event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== ' '
  );
}

/**
 * Writes a value at a dot path, copying the whole way down.
 *
 * A copy rather than a mutation: the store detects a change by identity, so
 * writing into the object already there produces a row that has changed and
 * does not look like it.
 */
function writePath<TData>(
  data: TData,
  field: string | undefined,
  value: unknown,
): TData | undefined {
  if (field === undefined || field === '') return undefined;
  const [head, ...rest] = field.split('.');
  if (head === undefined) return undefined;

  // A list stays a list, where a path has a place in one: `legs.0.price`.
  const copy = (Array.isArray(data) ? [...data] : { ...data }) as Record<string, unknown>;
  const nested = copy[head];
  const child = typeof nested === 'object' && nested !== null ? nested : {};
  copy[head] = rest.length === 0 ? value : writePath(child, rest.join('.'), value);
  return copy as TData;
}

const tagCache = new Map<string, ReturnType<typeof literal>>();

function tagFor(tag: string) {
  let cached = tagCache.get(tag);
  if (!cached) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(tag)) {
      throw new Error(`"${tag}" is not a valid custom element name for cellEditor.`);
    }
    cached = unsafeStatic(tag) as unknown as ReturnType<typeof literal>;
    tagCache.set(tag, cached);
  }
  return cached;
}
