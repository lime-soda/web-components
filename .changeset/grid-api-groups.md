---
'@lime-soda/grid': minor
---

A module goes by one name, for its option, its methods and its saved state. Two modules can no
longer replace each other's methods by accident.

**Changed**

- The methods of each module are in a group: `api.sort`, `api.tree`, `api.selection`, `api.edit`
  and `api.clipboard`. As before, a group is a type error unless its module is imported.

  | Was                                               | Now                                        |
  | ------------------------------------------------- | ------------------------------------------ |
  | `getSortModel` `setSortModel`                     | `sort.getModel` `sort.setModel`            |
  | `clearSort` `refreshSort`                         | `sort.clear` `sort.refresh`                |
  | `isExpanded` `setExpanded` `toggleExpanded`       | `tree.isExpanded` `.setExpanded` `.toggle` |
  | `expandAll` `collapseAll` `getPath`               | `tree.expandAll` `.collapseAll` `.getPath` |
  | `getSelectedRows` `getSelectedCount`              | `selection.getRowIds` `.getCount`          |
  | `isRowSelected` `getRowSelectionState`            | `selection.isSelected` `.getRowState`      |
  | `setRowSelected` `setRowsSelected`                | `selection.setSelected`, for one or many   |
  | `toggleRowSelected` `selectAll` `clearSelection`  | `selection.toggle` `.selectAll` `.clear`   |
  | `startEditingCell` `stopEditing` `getEditingCell` | `edit.start` `.stop` `.getCell`            |
  | `copyToClipboard`                                 | `clipboard.copy`                           |
  | `getDataAsCsv` `getDataAsTsv`                     | `clipboard.toCsv` `.toTsv`                 |

- `api.getOption(name)` and `api.setOption(name, value)` replace the pair of methods each feature
  had for its settings, such as `getSort` and `setSort`, and `getFilter`, `setFilter`,
  `getKeyboard` and `setKeyboard`.
- A module's option is under its `id`, and `optionKey` is gone. `provideApi` replaces
  `apiExtension`, and what it returns is `api.<id>`.
- The ids `cell-flash` and `selection-tree` are now `cellFlash` and `treeSelection`.
- A module that has the name of a grid option or of one of the grid's own methods is refused.

**Added**

- `context.api`, for a module to use the grid and the other modules as an application does.
- The types `FeatureOption`, `SortApi`, `TreeApi`, `SelectionApi`, `EditApi` and `ClipboardApi`.
