---
'@lime-soda/grid': minor
---

Edit `boolean` cells with a checkbox. They used to open a text input, which saved
the text `"true"` in place of the value.

- Space or a click changes the box, Enter or Tab saves it and Escape puts it back.
- The element is exported as `BooleanEditor` from `@lime-soda/grid/edit`.
- **Fixed:** a click inside any open editor no longer selects the row.
- **Fixed:** a double click inside an open editor no longer saves it early, which
  left Escape unable to undo the edit.
- **Fixed:** an editor extending `CellEditorElement` can declare `styles` as a list.
