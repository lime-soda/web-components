---
'@lime-soda/grid': minor
---

Let your own modules stand in for the built-in ones, or feed them.

- `GridModule` now has the methods modules use to ask each other for something:
  `provideSelectedRowIds`, `provideRowSort`, `provideRowFilter`,
  `provideMultiSelection` and `provideGridRole`. They worked before but were not
  in the types.
- **Breaking:** `provideSelectionMembership` is given a `SelectionHost`, with the
  rows on screen and the `isSelectable` test, and `new FlatMembership` takes one.
  The tree selection module no longer needs the built-in selection class.
- `tree: { treeColumn: null }` draws no expander or indent, so a module can draw
  its own.
- The clipboard leaves out any column with no field, `valueGetter` or
  `valueFormatter`, unless `columns` asks for it. It used to leave out only the
  selection column, and setting `excludeColumns` put that one back.
- Export the types a module needs: `HeaderDecoration`, `GridRole`, `GetRowNode`,
  `CellValueContext`, `CellFormatContext`, `FocusController`, `CellPosition`,
  `FocusEdge` and `FocusSection`, and `SelectionHost` and
  `SelectionMembershipProvider` from `@lime-soda/grid/selection`, and
  `TreeSelectionScope` from `@lime-soda/grid/selection/tree`.
