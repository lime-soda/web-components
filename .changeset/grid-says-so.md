---
'@lime-soda/grid': minor
---

The grid says so when it is given something it cannot do, and keeps what it was told.

**Changed**

- Adding or removing a module after the grid is made throws. It did nothing.
- A `getRowId` that gives the rows other ids throws. One that agrees with the last is used from
  then on. Neither had any effect before.
- `ls-grid-data-changed` is sent however the rows change, so also when a module changes them, when
  an edit is saved and when `rowData` is set. It is sent just after the change, and once for
  changes made together.
- A row has no `height` of its own. It moved the rows after it, but was not drawn. `rowHeight` in
  the grid options is the height of every row.

**Fixed**

- Columns set with `api.setColumnDefs` stay when `gridOptions` changes something else.
- Columns that a module has moved have the right `aria-colindex`.
- `structural` is true for rows that `setRowData` only put in another order, as it says.
- A module that follows the rows no longer breaks when it is given more than about 100,000 at once.
