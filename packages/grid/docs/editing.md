# Editing

```ts
import { EditModule } from '@lime-soda/grid/edit';

grid.gridOptions = {
  columns: [
    { field: 'instrument' },
    { field: 'price', valueType: 'number', editable: true },
    { field: 'size', valueType: 'number', editable: ({ data }) => !data.closed },
  ],
  modules: [new EditModule<Quote>()],
};

grid.addEventListener('ls-grid-cell-value-changed', ({ detail }) => {
  save(detail.rowId, detail.colId, detail.newValue);
});
```

No cell can be edited until its column says so with `editable`.

The grid has already changed the row when it sends `ls-grid-cell-value-changed`, so there is
nothing to write back. `detail.data` is the whole new row. If saving it fails, put the old
value back:

```ts
grid.addEventListener('ls-grid-cell-value-changed', async ({ detail }) => {
  if (await save(detail.rowId, detail.colId, detail.newValue)) return;
  const row = grid.api.getRow(detail.rowId)!;
  grid.api.applyTransaction({ update: [{ ...row, [detail.colId]: detail.oldValue }] });
});
```

## While values are changing

An open editor is left alone when an update arrives for its row. Saving changes that one value
and keeps the newest of the others. If the update changed the same value, the reader's wins.

## With the keyboard and mouse

| To           | Do                                                                   |
| ------------ | -------------------------------------------------------------------- |
| Open a cell  | Press Enter or F2, or double-click                                   |
| Type over it | Start typing                                                         |
| Save         | Press Enter to go down, or Tab to go across, or click somewhere else |
| Discard      | Press Escape                                                         |

## Editors

`valueType` chooses one.

| `valueType` | Editor         | Saves                                                       |
| ----------- | -------------- | ----------------------------------------------------------- |
| `text`      | A text field   | A string                                                    |
| `number`    | A number field | A number, or `undefined` when emptied                       |
| `date`      | A date field   | The kind of value the cell had, or `undefined` when emptied |
| `boolean`   | A checkbox     | `true` or `false`                                           |

A date held as text is saved as `yyyy-mm-dd` if that is how it was written, and otherwise as a
full ISO timestamp.

Text that is not a number or a date is [refused](#when-a-value-is-refused).
Typing does not open a date or a boolean cell.

## Checking or changing what is saved

`valueSetter` is given the new value and returns the new row, or `undefined` to refuse it. A
column with a `valueGetter` needs one, as it has no field to write to.

```ts
{
  field: 'price',
  valueType: 'number',
  editable: true,
  valueSetter: ({ data, value }) =>
    typeof value === 'number' && value > 0 ? { ...data, price: value } : undefined,
}
```

## When a value is refused

A value is refused when `valueSetter` returns `undefined`, or when the text is not a number or
a date.

- **After Enter or Tab**, the editor stays open with a red outline, for the reader to change the
  value or press Escape. Screen readers are told that it is invalid.
- **After a click somewhere else**, the editor closes and the cell shows the value it had.

Either way the grid sends `ls-grid-cell-edit-refused`. It cannot know why your `valueSetter`
refused, so say so yourself:

```ts
grid.addEventListener('ls-grid-cell-edit-refused', ({ detail }) => {
  showMessage(detail.reason === 'unreadable' ? 'Enter a number' : 'Enter a price above 0');
});
```

## Your own editor

Extend `CellEditorElement`, start from `this.value`, and call `this.commitValue` as it
changes. Give the column its tag name as `cellEditor`.

```ts
import { html } from 'lit';
import { CellEditorElement } from '@lime-soda/grid/edit';

class SideEditor extends CellEditorElement<string> {
  override render() {
    return html`
      <select
        aria-label=${this.label}
        @change=${(event: Event) => this.commitValue((event.target as HTMLSelectElement).value)}
      >
        ${['Buy', 'Sell'].map(
          (side) => html`<option ?selected=${side === this.value}>${side}</option>`,
        )}
      </select>
    `;
  }
}
customElements.define('side-editor', SideEditor);
```

```ts
{ field: 'side', editable: true, cellEditor: 'side-editor' }
```

The grid puts focus on the first field in it. For anything else, override `focusEditor()`. The
editor is as big as the cell, so give it `styles` that fill it.

The value is saved when the cell closes. Call `this.rejectValue()` while what is entered is
not a value, so that nothing is. When a value is refused, `this.invalid` is `true`: put
`aria-invalid` on your field.

## Options

Set under `edit` in the grid options, or with `setEdit`.

<!-- api type EditModuleOptions modules/edit -->

| Name                 | Type      | Description                                                                                                                                  |
| -------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `editable?`          | `boolean` | Whether a cell can be edited when its column does not say.                                                                                   |
| `editOnDoubleClick?` | `boolean` | Opens an edit on double click. On by default: the mouse needs a way in.                                                                      |
| `editOnTyping?`      | `boolean` | Opens an edit when a printable character is typed over a focused cell, and seeds the editor with it. On by default, as in every spreadsheet. |

<!-- /api -->

## Column settings

<!-- api type ColumnDef modules/edit -->

| Name           | Type                                                               | Description                                                       |
| -------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `editable?`    | `boolean \| ((params: EditableParams<TData>) => boolean)`          | Whether this column's cells can be edited.                        |
| `cellEditor?`  | `string`                                                           | Custom element name for the editor. Defaults to the value type's. |
| `valueSetter?` | `(params: ValueSetterParams<TData, TValue>) => TData \| undefined` | Produces the updated row from an edited value.                    |

<!-- /api -->

## Methods

<!-- api type GridApi modules/edit -->

| Method                                                    | Description                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------- |
| `getEdit(): Readonly<EditModuleOptions>`                  | The edit settings.                                                  |
| `setEdit(options: EditModuleOptions): void`               | Replaces the settings, as `edit` in the grid options does.          |
| `startEditingCell(rowId: string, colId: string): boolean` | Opens an editor. Returns false when the cell is not editable.       |
| `stopEditing(commit?: boolean): void`                     | Closes the open editor, writing its value unless `commit` is false. |
| `getEditingCell(): EditingCell \| null`                   | The cell being edited, or null.                                     |

<!-- /api -->

## Events

| Event                        | Sent when                | `detail`                                     |
| ---------------------------- | ------------------------ | -------------------------------------------- |
| `ls-grid-cell-edit-started`  | An editor opened         | `{ rowId, colId }`                           |
| `ls-grid-cell-edit-stopped`  | An editor closed         | `{ rowId, colId, committed }`                |
| `ls-grid-cell-edit-refused`  | A value was not accepted | `{ rowId, colId, value, reason }`            |
| `ls-grid-cell-value-changed` | A new value was saved    | `{ rowId, colId, oldValue, newValue, data }` |
