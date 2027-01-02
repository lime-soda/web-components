# @lime-soda/grid

## 0.11.2

### Patch Changes

- Updated dependencies [ee86189]
- Updated dependencies [ee86189]
  - @lime-soda/tokens@0.5.2
  - @lime-soda/input@0.4.2
  - @lime-soda/checkbox@0.2.2
  - @lime-soda/icon@0.2.2

## 0.11.1

### Patch Changes

- Updated dependencies [6f2539c]
  - @lime-soda/tokens@0.5.1
  - @lime-soda/checkbox@0.2.1
  - @lime-soda/icon@0.2.1
  - @lime-soda/input@0.4.1

## 0.11.0

### Minor Changes

- 47a09b5: A module can add rows with data of their own, such as a total. They were drawn blank.

  **Added**

  - A row that a stage adds can have `data`, which its columns show. It can be given focus and
    copied from, but is not selected, edited or exported.

- bdfe42b: A module goes by one name, for its option, its methods and its saved state. Two modules can no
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

- 68c31f1: An application or a module can tell which cell an event of the mouse is from.

  **Added**

  - `api.getCellFromEvent(event)` gives the cell, with its row, column, value and element, for any
    event the browser sends. `api.getColumnFromEvent(event)` works on headings as well.
  - `context.listen(type, listener)`, for a module to listen on the grid until it is destroyed.
  - The type `EventCell`.

  **Changed**

  - `onActivate` is gone from what `rowDecorator` returns. Use `context.listen('click', …)`.

- 7299e9c: The grid exports what an application, a module or a cell renderer needs, and keeps its internals
  to itself.

  **Changed**

  - A module is given `context.store` and `context.rows` in place of `context.pipeline`: the rows
    the grid was given, and the rows it shows. `context.focus` reads and moves focus, and no more.
  - `CellRendererElement` has `row`, as modules are given it, and a new `getModule()`, which draws
    the renderer again when a module changes. `grid` and `contextColumn` are gone: use `api` and
    `column`.
  - `controller` on `ls-grid` is no longer in the types. Use `grid.api`.

  **Removed**

  - From `@lime-soda/grid`: `GridController`, `GridPipeline`, `ModuleRegistry`, `RowProjector`,
    `RowStore`, `FocusController`, `resolveColumns`, `PHASE_ORDER`, `GRID_EVENTS`, `GridInstance`,
    `GridRow`, `GridCell`, `GridHeaderCell`, `ELEMENTS`, `defineElements`, the four contexts and
    `RowContextValue`, and the types `LayoutEngine`, `ViewportMetrics` and
    `ColumnResolutionOptions`. Import a layout, such as `@lime-soda/grid/flow`, to register the
    elements.
  - From the modules: `TreeIndex`, `TreeIndexOptions`, `FlatMembership`, `GridSelectionCheckbox`,
    `compareValues`, `EDIT_EVENTS`, and the text, number, date and boolean editor classes.

- dc9e9e0: The keyboard keeps working when the focused cell is not on the page:

  - Focus stays in the grid when the focused row is scrolled away, sorted, filtered out or
    removed. It used to go to the page, and Tab could not always get back in.
  - Ctrl-End goes to the last row, and Ctrl-Home to the first, whether or not they are drawn.
  - Page Up and Page Down move by a screenful in the `stack` layout.
  - Enter and Space on a heading sort by it, and on the heading of the checkboxes select every row.
  - A grid with no rows can be tabbed into, at its headings.

  `scrollToRow` works in the `stack` layout, for rows that are not drawn as well.

- 916d64c: **Removed:** the `registerLayoutEngine`, `createLayoutEngine`, `FlowLayoutEngine` and
  `StackLayoutEngine` exports. A grid only takes the `flow` and `stack` layouts, so there was
  nothing to add with them.
- cf9271f: A module registers the elements it draws when a grid first uses it, and no longer when it is
  imported. An application that registers its own `ls-checkbox`, `ls-input` or `ls-icon` before
  then keeps it. One that used those elements itself without importing them now has to, from
  `@lime-soda/icon/define` and the like.
- 0c7973c: Keep the headings when there are no rows to show, with a message under them.

  It says "No rows to show" when `rowData` is empty or a filter matches nothing. Put your own in
  the `empty` slot. It has the `--grid-empty-text` and `--grid-empty-padding` tokens and an
  `empty` part. `api.getLayout()` now has one instance, with no rows, where it had none.

- 83186e5: - What a `colSpan` function is given is the type `ColSpanContext`, which is now exported. It was
  called `CellContext`, as is the different type that a module is given.
  - The classes `ls-grid-sortable` and `ls-grid-tree-cell` and the attribute `data-ls-grid-depth`,
    which styled nothing, are gone from headings and cells.
  - `treeSelection` reads the hierarchy as `tree` does, and `getParentId` in `tree` is given the
    row's id as well as its data.
- 0c7973c: Keep working after being taken out of the page and put back, and draw when the options come late.

  - A grid that is put back has the rows, the settings, the scroll position and the `api` it had.
    Before, it was empty for good.
  - A module's `init` is called again when the grid is put back, after the `destroy` that is
    called when it is taken out.
  - Rows set before `gridOptions` are no longer lost, and a grid that was in the page before it had
    `gridOptions` is no longer blank.

- 0c7973c: Tell people when an edit is refused.

  - After Enter or Tab, an editor whose value is refused stays open and is outlined, in
    `--grid-focus-color-invalid`. Before, it closed and the old value came back. Clicking
    somewhere else still closes it.
  - `ls-grid-cell-edit-refused` says which cell, what the value was and why.
  - `ls-grid-cell-edit-stopped` has `committed: false` when the value was refused.
  - A cell editor of your own has an `invalid` property.
  - `ls-input` passes `aria-invalid` on to its field.

- bf2b6b6: - Ctrl-C with no rows selected copies the focused cell, and no longer every row shown.
  `clipboard.copy()` still copies them all.
  - `ls-grid-selection-changed` is sent when a selected row is removed. It is not sent for
    selecting what is selected already, and its `count` is always the length of `selected`.
  - Clicking a row that cannot be selected, with `clickToSelect`, keeps the selection.
  - An update that gives a row another parent moves it there, in the tree and for selecting groups.
  - A row replaced through `add` is filtered and sorted as an updated one is.
  - A cell that changed while it was scrolled away does not flash when it comes back, and every
    copy of a repeated heading flashes.
  - Editing a value inside a list, such as `legs.0.price`, keeps the list a list.
- 7f466ea: A hovered or selected row is painted on the row and not on each of its cells, so a module that
  pins a cell can give it `background: inherit`. The classes `ls-grid-row-hover` and
  `ls-grid-cell-selected` are gone from the cells.
- adf3424: A price feed can follow only the rows in view.

  **Added**

  - `ls-grid-rows-in-view-changed` is sent when rows come into view or leave it, with their ids in
    `entered` and `left`. All of them leave when the grid is hidden or out of the page.
  - `api.getRowIdsInView()` gives those in view now.
  - The type `RowsInViewChangedDetail`.

- cc08e0a: The grid says so when it is given something it cannot do, and keeps what it was told.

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

- 62ee05e: The `flow` layout puts only the blocks near the view in the page. Each of the others used to be
  an empty box there, so the more rows there were the longer the grid took to draw.

  **Changed:** the heights of rows and headings and the space between blocks are set only by the
  `rowHeight`, `headerHeight` and `instanceGap` options. The `--grid-row-height`,
  `--grid-header-height` and `--grid-instance-gap` tokens are gone. So are
  `--grid-instance-placeholder-background`, the `placeholder` part and the `InstanceVirtualizer`
  export, as there are no empty boxes.

  **Fixed:**

  - `scrollToRow` in the `flow` layout goes to the row. It stopped 2px short for every block on the
    way, which for a row far along left it out of view.
  - The border of a block is drawn over its edge, so it can be any width. A full block used to
    be 2px too tall, and its bottom border was cut off.
  - The `stack` layout keeps showing the rows it is scrolled to when a setting changes.
  - The `flow` layout works in a page that reads from right to left.

- f809173: - The grid's words can be put in another language, with `labels` in the grid options, and under
  `tree` and `selection` for those modules.
  - When `maxInstances` leaves rows out, the grid says how many after the last block. Style it with
    `::part(not-shown)`, `--grid-not-shown-text` and `--grid-not-shown-padding`.
  - `ls-grid-copy-failed` is sent when the clipboard refuses a copy.
  - An `aria-label` on the element is kept.
  - Shift-clicking a sorted heading turns it round where it is among the sorted columns, and no
    longer moves it to the end.
  - What a module puts on a heading is taken off when it no longer applies, so a column that stops
    being sortable stops saying that it is.
  - Blocks in the `flow` layout close up when the checkbox column is hidden.
  - Sorting text is about ten times faster.

### Patch Changes

- c50e785: Only the cells that changed are drawn again when a price moves a row. Every cell on screen was,
  as each of them had read something that the new layout might have changed.

  The same goes for elements made with `SignalWatcher`: one that reads a `computed` is drawn again
  only when its answer is different.

- 752ca77: Scrolling the `stack` layout draws only the rows that come into view, and moving focus draws
  only the cell it left and the one it went to. Both drew every cell on screen.
- af0166b: A group heading repeated at the top of a block answers the mouse, as the first one does: its
  expander, its checkbox, and a click on the row. Focus goes to the first. An editor opens only in
  the first, where before one was drawn in every copy.
- 2a5f52d: Going to a heading with the keyboard in the `stack` layout scrolls the rows with it. The
  headings moved alone, and were then over the wrong columns.

  A cell that is partly out of view is scrolled wholly into view when the keyboard goes to it.

  A module can pin a heading with `position: sticky`, as it can a cell. "Writing a module" now
  shows how to resize and pin columns.

- 3dfdde8: Tab goes into the grid at a cell that is in view. After scrolling it could be one off to the
  side, or above, and the grid scrolled back to it.

  In Firefox, one press of Tab reaches a cell. The first used to stop at the scrolling area, where
  the arrow keys did nothing.

  The `stack` layout stays where the reader scrolled to while a feed changes the order of the
  rows. It used to scroll after one of them.

- 0aed9f2: The examples in the docs trade soda.
- Updated dependencies [af0166b]
- Updated dependencies [cf9271f]
- Updated dependencies [e7d99ea]
- Updated dependencies [0c7973c]
- Updated dependencies [0c7973c]
- Updated dependencies [62ee05e]
- Updated dependencies [f809173]
- Updated dependencies [0aed9f2]
  - @lime-soda/checkbox@0.2.0
  - @lime-soda/input@0.4.0
  - @lime-soda/icon@0.2.0
  - @lime-soda/tokens@0.5.0

## 0.10.0

### Minor Changes

- 14b21b7: Edit `boolean` cells with a checkbox. They used to open a text input, which saved
  the text `"true"` in place of the value.

  - Space or a click changes the box, Enter or Tab saves it and Escape puts it back.
  - The element is exported as `BooleanEditor` from `@lime-soda/grid/edit`.
  - **Fixed:** a click inside any open editor no longer selects the row.
  - **Fixed:** a double click inside an open editor no longer saves it early, which
    left Escape unable to undo the edit.
  - **Fixed:** an editor extending `CellEditorElement` can declare `styles` as a list.

- bddd651: Draw selection with `ls-checkbox`, and the expander and sort arrows with `ls-icon`,
  so they match the rest of the design system and look the same in every browser.

  - **Tokens:** add `--grid-checkbox-size`. `--grid-expander-font-size` is now
    `--grid-expander-icon-size`, and `--grid-sort-font-size` is now
    `--grid-sort-icon-size`.
  - **Fixed:** `--grid-checkbox-color`, `--grid-checkbox-disabled-opacity` and the
    focus ring's tokens now reach the checkbox in each row. Only the one in the
    heading used them.
  - `::part(selection-checkbox)` is now the `ls-checkbox`, not a native input.
  - Replace an icon everywhere with `registerIcons` from `@lime-soda/icon`.

- e031fd4: Build the keyboard into the grid and Shift-click into selection, and remove named
  column types.

  - **`KeyboardModule` is gone, and its keys always work**: arrows, Home, End, Page
    Up, Page Down, jumps with Ctrl or Cmd, Tab and Escape. Set `instanceJump` and
    `skipRow` with `keyboard` in the grid's options or `api.setKeyboard()`.
    `KeyboardOptions` and `SkipRowParams` are exported from `@lime-soda/grid`.
  - **`RowRangeModule` is gone, and Shift-click always selects a span** in `multi`
    mode. The hooks behind it (`RangeHandler`, `provideSelectionRange()`,
    `getAnchor()`, `clickSelects` and `selectionMode`) are gone with it.
  - **`columnTypes` and a column's `type` are gone.** Spread a shared object into
    the columns that need it: `{ ...money, field: 'price' }`.

  Remove both modules from `modules`, and their imports: `@lime-soda/grid/keyboard`
  and `@lime-soda/grid/selection/row-range` no longer exist.

- 051d0dd: Let your own modules stand in for the built-in ones, or feed them.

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

- 42886b2: Configure every module the same way: by its own key in the grid's options, and by
  a method on the api that takes the same value.

  ```ts
  grid.gridOptions = {
    columns,
    modules: [new SelectionModule(), new SortModule()],
    selection: { mode: 'single' },
  };

  grid.api.setSort({ multiSort: false });
  ```

  - **Module constructors take no options, and `setOptions` is gone.** Move them to
    `tree`, `sort`, `selection`, `treeSelection`, `cellFlash`, `keyboard`,
    `clipboard` and `edit`.
  - **Setting replaces what was there.** Spread the matching getter to change one
    setting: `api.setSort({ ...api.getSort(), multiSort: false })`.
  - **An option that nothing uses is an error**, whether its module is missing or it
    is misspelt.

  Changing `getParentId` now rebuilds the tree. Changing the edit settings no longer
  closes an open editor whose cell can still be edited. A grid with no selection
  mode set now announces that several rows can be selected, as they can.

- 6044fb2: **Breaking:** rename the design tokens to one convention. Only the names change: every
  value is the same.

  Everything set on `:root` now starts with `--ls-`, so it cannot clash with an
  application's own properties, and a colour is named by its use and then its role.
  Load `variables.css` from this release of `@lime-soda/tokens`, or components have no
  colours or sizes.

  | Before                                                                     | After                                                             |
  | -------------------------------------------------------------------------- | ----------------------------------------------------------------- |
  | `--color-*` `--size-*` `--font-*` `--motion-*`                             | `--ls-color-*` `--ls-size-*` `--ls-font-*` `--ls-motion-*`        |
  | `--theme-color-background-{default,surface,muted}`                         | `--ls-color-background-*`                                         |
  | `--theme-color-text-{default,muted,inverse}`                               | `--ls-color-text-*`                                               |
  | `--theme-color-border-*`                                                   | `--ls-color-border-*`                                             |
  | `--theme-color-accent` `--theme-color-accent-subtle` `--theme-color-focus` | `--ls-color-accent` `--ls-color-accent-subtle` `--ls-color-focus` |
  | `--theme-spacing-*` `--theme-radius-*` `--theme-typography-*`              | `--ls-spacing-*` `--ls-radius-*` `--ls-typography-*`              |
  | `--theme-color-<role>-background`                                          | `--ls-color-background-<role>`                                    |
  | `--theme-color-<role>-background-hover`                                    | `--ls-color-background-<role>-hover`                              |
  | `--theme-color-<role>-background-active`                                   | `--ls-color-background-<role>-active`                             |
  | `--theme-color-<role>-background-subtle`                                   | `--ls-color-background-<role>-subtle`                             |
  | `--theme-color-<role>-text`                                                | `--ls-color-text-<role>`                                          |
  | `--theme-color-<role>-text-on-background`                                  | `--ls-color-text-on-<role>`                                       |
  | `--button-size-<size>-border-radius`                                       | `--button-size-<size>-radius`                                     |
  | `--button-variant-<variant>-*`                                             | `--button-<variant>-*`                                            |

  `<role>` is `primary`, `secondary`, `success`, `warning`, `error` or `info`, and
  `<variant>` is `primary`, `secondary`, `outline` or `ghost`.

  To rename them in a stylesheet, run these in order. The last also matches properties of
  your own that start the same way, so check what it changes.

  ```bash
  sed -E -i.bak \
    -e 's/--theme-color-(primary|secondary|success|warning|error|info)-text-on-background/--ls-color-text-on-\1/g' \
    -e 's/--theme-color-(primary|secondary|success|warning|error|info)-(background|text)/--ls-color-\2-\1/g' \
    -e 's/--theme-/--ls-/g' \
    -e 's/--button-variant-/--button-/g' \
    -e 's/(--button-size-(sm|md|lg))-border-radius/\1-radius/g' \
    -e 's/(^|[^A-Za-z0-9_-])--(color|size|font|motion)-/\1--ls-\2-/g' \
    styles.css
  ```

  In JavaScript, the token object loses its `theme` level (`tokens.theme.color.text` is
  `tokens.color.text`), and the button's exports lose `variant`
  (`tokens.variant.primaryBackground` is `tokens.primary.background`) and shorten
  `borderRadius` (`tokens.size.smBorderRadius` is `tokens.size.smRadius`).

- 2667c83: `addEventListener` knows the components' own events, so `event.detail` has its type:

  ```ts
  grid.addEventListener('ls-grid-selection-changed', ({ detail }) => detail.selected);
  ```

  A grid module's events are known once the module is imported. `ls-grid-layout-changed`,
  `LayoutChangedDetail` and `GRID_EVENTS.LAYOUT_CHANGED` are gone: the event was never sent.

### Patch Changes

- 2667c83: New docs. Each package's README says when to use the component and lists its whole API and
  every token. The grid's are split by feature, in the package's `docs` folder.
- 4977eba: A cell that flashes in a selected row fades back to the row's colour, not to white.
- a57ab8c: The focus ring is drawn whole around a cell being edited, and around any cell
  whose renderer has a background. The renderer covered part of it.
- 9a4dcd9: A grid that is moved to another place in the page keeps its rows, its settings and its
  selection. It went blank before.
- e8667a2: Update dependencies: `signal-polyfill` 0.2.3 in the grid, and `glob` 15 and
  `style-dictionary` 5.8 in the tokens.
- 1ee3a9f: Fix types going missing when an application adds its own to `GridApi`,
  `GridOptions` or `ColumnDef`. Declaring them on `@lime-soda/grid` could hide the
  ones the built-in modules add, or be hidden by them, depending on the order of
  imports. `GridState` is now exported, so a module can add its own state to it.
- 86e968e: A partly selected group's row says `aria-selected="false"`, and its checkbox says it
  is partly ticked. The row said `mixed`, which is not a value a row can have.
- Updated dependencies [2667c83]
- Updated dependencies [bddd651]
- Updated dependencies [c1172b5]
- Updated dependencies [bddd651]
- Updated dependencies [242caa6]
- Updated dependencies [bddd651]
- Updated dependencies [e8667a2]
- Updated dependencies [6044fb2]
- Updated dependencies [2667c83]
  - @lime-soda/checkbox@0.1.0
  - @lime-soda/icon@0.1.0
  - @lime-soda/input@0.3.0
  - @lime-soda/tokens@0.4.0

## 0.9.0

### Minor Changes

- 232a0c1: Remove what a trading grid does not need, ahead of v1.

  - **Filtering is a function.** Set `filter` in the grid's options or call
    `api.setFilter(fn)`. The filter model, its operators, the quick filter, both
    sets of filter boxes, `filterable`, `filterType` and the `filterInputWidth` and
    `filterFontSize` tokens are gone. The filter is no longer part of `getState()`.
  - **`@lime-soda/grid/columns` is gone**, with resizing, moving and pinning. Set
    order and width with `api.setColumnDefs()`.
  - **`@lime-soda/grid/range` is gone**, and with it pasting, filling down and
    copying a range. Editing a cell and copying rows are unchanged.
  - **The strip under the headings is gone**, with `provideHeaderBandHeight`,
    `renderHeaderBand` and the `header-band-cell` part. A module can still add
    controls to a heading with `headerSlot`.
  - **`enableScrollJacking` is gone.**

  A module, built in or your own, can now be configured by a key in the grid's
  options, through `optionKey` and `configure`.

- 0e09175: Name the grid's tokens after the part they style, as the button's are, and make
  CSS the one way to set them.

  - **Tokens are grouped by part.** `--grid-border-subtle` is now
    `--grid-cell-border` and `--grid-header-border`, `--grid-selection-background`
    is `--grid-row-background-selected`, and so on. The README lists them all.
  - **A border is a single token** holding its width, style and colour.
  - **The size tokens work.** `--grid-row-height`, `--grid-header-height` and
    `--grid-instance-gap` had no effect. They now set the layout wherever
    `gridOptions` leaves the size unset, so rows and headings default to 24px
    instead of 32px and the gap between instances to 8px instead of 16px.
  - **The `theme` option is gone**, with `GridTheme` and its helpers, as are the
    tree's `indentSize` and the cell flash's `duration`. Set the tokens in CSS.
  - Properties the grid sets for itself start with `--_grid-`, so every `--grid-`
    property is a token you can set.

  Each exported token is typed as the single CSS value it is, so it can be used
  outside a stylesheet.

- 6fe49f2: Fix cell editors, which ignored the keyboard: every key typed into one was
  cancelled before it arrived. The character that opens an editor is also kept
  now, and a value that ticks during an edit no longer replaces what is being
  typed.

  Number and date columns are edited with native number and date inputs. Text that
  is not a number or a date is never saved, where a number used to keep whatever
  had parsed so far, and either can be emptied. A date column keeps the kind of
  value it holds, where editing used to turn it into text. `cellEditor` still
  overrides the editor for a column.

  A day written as `2026-03-05` is read as that day everywhere. It used to show as
  the day before west of Greenwich.

  Custom editors have a `rejectValue` callback, for when what they hold is not a
  value.

### Patch Changes

- aa54e38: Document the edit, cell range and column events in the custom elements manifest,
  and remove an event called `type` that never existed. The README now covers
  editing, cell ranges, pasting, filling down and the floating filter row.

  The error for a layout that was not imported now recommends
  `@lime-soda/grid/layouts` rather than the root entry, which registers nothing.

- 512d287: Draw the first row of each instance in the flow layout. It had no height unless a
  module put controls under the headings.
- 93bdbb4: Give the grid's cells and headings one `padding` token each, as the button and
  input have, in place of a horizontal one: `--grid-cell-padding` and
  `--grid-header-padding`.

  Add tokens for the values that were still fixed: the easing of the grid's flash,
  the line style of the focus ring on every component, and the line style of the
  input's border. The defaults look the same as before.

- Updated dependencies [82a19fc]
- Updated dependencies [6fe49f2]
- Updated dependencies [93bdbb4]
- Updated dependencies [232a0c1]
- Updated dependencies [0e09175]
  - @lime-soda/input@0.2.0
  - @lime-soda/tokens@0.3.0

## 0.8.1

### Patch Changes

- Updated dependencies [23bc505]
  - @lime-soda/tokens@0.2.1
  - @lime-soda/input@0.1.1

## 0.8.0

### Minor Changes

- 20deda6: Fill down with Ctrl-D.

  Copies the top row of the cell range down through the rest of it, or — with no
  range — the focused cell from the row above, which is what Ctrl-D means to
  anyone arriving from a spreadsheet. On by default, and available as
  `api.fillDown()`.

  The key is claimed only when there is something to fill, so on the first row of
  a grid it is left to the browser rather than taken and wasted.

  Values rather than text: a fill is not a round trip through the clipboard, so a
  number stays a number and a column whose value is an object survives being
  filled.

- 70da54b: Add a floating filter row: `new FilterModule({ floatingFilter: true })`.

  A strip of filter boxes beneath the column headings, which is the answer to the
  problem `headerUi` has — a trading grid's columns are 80-100px, and a box
  sharing that line with the label crushes the label to an initial. Given a strip
  of its own, a box fits any column. Opt-in, and `floatingFilterHeight` sets how
  tall it is.

  Core gains a `HeaderBandProvider` capability for it: a module declares a band's
  height and its content per column, and the height reaches the layout engine so
  the rows below are sized knowing the band is there.

- 2c91cb5: Paste into a cell range: `new ClipboardModule({ pasteOnKeyboard: true })`.

  Ctrl-V writes the clipboard into the grid, starting at the top-left of the cell
  range if one is drawn and the focused cell otherwise — the same precedence
  copying uses. A single value fills a whole range, which is the case people reach
  for; a block is written from that corner and clipped at the grid's edges rather
  than tiled.

  Off by default, because a paste writes and a copy does not. It needs a module
  that can write cells — the edit module — found through a declared capability, so
  the clipboard still knows nothing about what a column will accept.

  Text becomes the column's own type on the way in, so a number column pasted into
  holds a number rather than the text of one. A cell that will not take an edit is
  skipped rather than failing the paste, and the whole block is one transaction.

### Patch Changes

- 0ff050b: Add `@lime-soda/input`: `ls-input`, a single-line text input.

  Deliberately thin — it draws a box, holds a value and says what it is, and
  leaves keys alone, because what a key means belongs to whoever places it. A cell
  editor wants Enter, Tab and Escape; a filter box wants the grid never to see
  them.

  Everything visual comes from `--input-*` and the field is exposed as
  `::part(field)`, which is how a host places it under its own rules. The grid's
  cell editors do exactly that: they drop the border, the radius and the focus
  ring and re-point the padding to the cell's, so the input fills a cell without
  knowing a grid exists. Its column filters keep the input's own appearance.

  The grid's private text field is gone, and with it `--grid-filter-padding` —
  the input owns its padding now.

- 8e34bf7: Fixes from a review of the CSS, the part names and the module bundling.

  `::part(header-band-cell)` matched nothing: the floating filter's band cell was
  rendered but never added to the forwarding chain, so it never reached the host.
  The range module declared a `cell-range` part it never rendered — a name in the
  manifest that nothing answered to.

  The cell-flash module carried hard-coded green, red and grey as fallbacks for
  its design tokens: three colours from no palette in particular, in a package
  whose claim is that appearance comes from tokens. A missing token now means no
  flash, which is what a missing design system should look like.

  Three spacing tokens — `gapSmall`, `gapMedium`, `gapLarge` — for the gaps
  components were writing as literals because nothing named them.

- Updated dependencies [0ff050b]
  - @lime-soda/input@0.1.0

## 0.7.2

### Patch Changes

- 9a64049: Tell a reader a cell range exists, and stop the active cell competing with it.

  Cells in a range now carry `aria-selected`, and the grid carries
  `aria-multiselectable` when something installed can hold more than one selection
  — row selection in multi mode says so too, which it never did. Before this the
  rectangle existed only for people who could see the tint.

  The cell the caret is in is drawn in the range's own colours: no tint, and its
  ring recoloured from the design system's focus colour to the accent the
  rectangle is drawn in. It was both tinted and ringed, in a different hue from
  the block it sat in, so it read as something else entirely rather than as the
  caret inside the selection.

- 7b87930: Share one text field between cell editing and column filtering.

  The editors and the filter each rendered their own input, with their own
  padding, border, focus treatment and accessible-name plumbing — which is how the
  editors came to be missing a name at all. `ls-grid-text-field` owns the box and
  the value; keys stay with whoever put it there, because an editor wants Enter,
  Tab and Escape and a filter wants the grid never to see them.

  `type` is passed through, so a filter is still announced as a searchbox and an
  editor as a textbox.

  No new tokens: every value a field needs was already described by one.

## 0.7.1

### Patch Changes

- 29f9f1f: Fix cell ranges doing nothing from the keyboard when the keyboard module is
  installed.

  Shift-arrow drew a single cell and never grew it. The registry offers a key
  press to each module until one reports it handled, and the keyboard module
  claimed every arrow — so the range module, registered after it, was never
  offered the press. A shifted arrow is not navigation, and the keyboard module
  now declines it. With nothing installed to extend a range, it falls through to
  core's navigation floor and still moves.

  An unshifted arrow had the same problem in reverse: the range could not clear on
  a key it was never given, so a rectangle stayed drawn while the caret walked out
  of it. It reads the focus position instead, which is state both modules agree on
  however it got there. Pressing a cell also moves the caret to it, as clicking
  one already did.

## 0.7.0

### Minor Changes

- 526f0d8: Add `@lime-soda/grid/range`: selecting a rectangle of cells.

  Drag across cells, or hold shift with the arrows, to mark out a block. The
  clipboard takes it: `rows: 'range'` copies those rows and only the columns the
  rectangle spans, which is the half a row-based export cannot do — three
  instruments and, from them, just the two size columns. An unqualified Ctrl-C
  prefers a rectangle over a row selection, because drawing one is the more
  specific statement.

  Separate from row selection, and the two coexist. They answer different
  questions, and collapsing one into the other would make the narrowing above
  impossible to express.

  The clipboard finds the range through a declared capability rather than
  importing the module, so either can be installed without the other.

## 0.6.1

### Patch Changes

- 7051125: `EditModule.setOptions`, so editing can be reconfigured after registration.

  Every other module has this. A grid keeps the modules it was given, so changing
  a setting by constructing a new one leaves the new instance unregistered and the
  setting apparently ignored. An edit open under the old rules is closed rather
  than left open on a column that may no longer be editable.

## 0.6.0

### Minor Changes

- 651ffff: Add `@lime-soda/grid/edit`: editing a cell in place.

  A column opts in with `editable`, which also takes a predicate for the common
  case that only some rows accept a change. Enter, F2, a double click or simply
  typing opens an editor; Enter commits and steps down, Tab commits and steps
  across, Escape discards, and focus leaving commits — losing a half-typed value
  by clicking away is what people report as a bug.

  Editors are custom elements, as cell renderers are. Two ship, chosen by the
  column's `valueType`, and an application supplies its own with `cellEditor`. An
  editor is asked only to show a value and say when it changed, so it needs to
  know nothing about the store. A column whose value comes from a `valueGetter`
  has no field to write back to and needs a `valueSetter`; without one the write
  is dropped rather than guessed at.

  Core gains one hook for this, `cellContent`, which lets a module replace a
  cell's content rather than bracket it. At most one module may claim a cell.

## 0.5.0

### Minor Changes

- 6e3b640: Add `valueType` to a column: `text`, `number`, `date` or `boolean`.

  It decides which edge the value sits against and how it reads when nothing
  formats it — numbers to the right with their separators, dates in the reader's
  format, booleans centred and in words. A `valueFormatter` still wins, and
  `align` overrides the edge on its own.

  Declaring nothing keeps the current behaviour, so this changes no existing grid.

  Fixes a right-alignment rule that had been in the cell's stylesheet with nothing
  able to set it: every column of numbers read down its left edge.

- c4cf0a9: Draw each border once, and rule the columns the whole way down.

  A row separator is a cell's bottom border, so on the last row of a container it
  had nothing to separate and landed on the container's own bottom edge — two
  lines a pixel apart at the foot of every instance and of the stack layout's
  body. The last row no longer draws one. The stack layout's sticky group band is
  the exception and says so: its last row is not at a container edge, and that
  separator is the only thing dividing the pinned heading from the rows moving
  under it. The band drops its own bottom border instead, keeping its sides so the
  body's outline runs unbroken through the row it covers.

  Cells now carry the column rule their headings already had. It stopped at the
  bottom of the header, so a grid was ruled into columns for forty pixels and then
  dissolved.

### Patch Changes

- cac02cb: Keep the flow layout reachable by Tab after scrolling.

  The grid's single tab stop was anchored to one instance, and the flow layout
  releases instances as they leave the viewport. Scroll far enough and the anchor
  named a placeholder: no rendered cell was tabbable, the scroller held no
  focusable content — `scrollable-region-focusable` — and a keyboard user could
  not reach what was on screen.

  The tab stop now falls back to the first cell that is actually built. The
  remembered position is kept, so Tab still returns to the cell you left once its
  instance is back on screen; only the stop moves while it is away.

- 7ad4fdb: Give the selection column's heading a name.

  A word above a column of tickboxes is noise, so the column carries no visible
  text — which left its heading with no accessible name at all, and axe reporting
  `empty-table-header`. In multi mode the select-all control happened to supply
  one; in single mode there is no such control and the heading was anonymous.

  It now carries its name as visually hidden text, read aloud and never drawn. An
  `aria-label` does not satisfy the rule, which asks for content.

## 0.4.1

### Patch Changes

- 5da8910: Fix two things assistive tech was being told wrongly.

  Cells had no `role`. A `role="grid"` whose rows contain unroled elements is not
  a grid, and a screen reader moving through it found rows of nothing. They are
  `gridcell` now.

  A column heading took its accessible name from its contents, so every control a
  module put in the header joined it — with sorting and column arranging
  installed, "Price" was announced as "Price Move Price Resize Price". A heading
  is now named for its column, so the affordances stop describing the data.

- d8a92b5: Fix `aria-hidden-focus` on the rows and headers a continuation instance repeats.

  Both were hidden from assistive tech while staying focusable, which is a
  contradiction — and they needed opposite fixes.

  A continuation's header is now real. Focus goes to each instance's own header
  deliberately, and once the reader has scrolled right every header on screen is a
  continuation, so hiding them put sorting and filtering beyond both the mouse and
  the keyboard. Each instance is its own rowgroup, so a heading row is honest;
  only the first claims `aria-rowindex="1"`.

  A repeated ancestor row is now `inert` and skipped by keyboard navigation. That
  one really is a second drawing of a row already present, so the copy cannot be
  operated while the original still can be.

  The grid's Storybook stories now gate on accessibility rather than carrying this
  as a known exception.

## 0.4.0

### Minor Changes

- caa4fbe: Add `@lime-soda/grid/columns`: resize, reorder and pin columns.

  Each header gains a grip to move the column and a handle to resize it, both
  operable from the keyboard. `api.getColumnState()` and `setColumnState()`
  round-trip the arrangement for persistence.

  `pinned: 'left' | 'right'` holds a column against an edge in the stack layout,
  and is inert in the flow layout — an instance there is sized to its own columns
  and the scroller moves between instances, so nothing slides out from under the
  viewport for a pinned column to stay in front of.

  Modules can now rewrite the resolved columns through a `transformColumns` hook,
  which is what carries all three without core knowing about any of them.

## 0.3.0

### Minor Changes

- f4dc3ab: Remove the deprecated `ValueGetterParams` and `ValueFormatterParams` aliases.

  They were kept for one release when the cell contexts were split into three
  tiers. Use `CellValueContext` for a `valueGetter` and `CellFormatContext` for a
  `valueFormatter` — the aliases pointed at exactly these, so the change is a
  rename.

## 0.2.0

### Minor Changes

- a274376: Add `@lime-soda/grid/clipboard`: copy to the clipboard, and CSV or TSV export.

  Ctrl-C — Cmd-C on macOS — copies the selection, or the filtered rows when
  nothing is selected. `api.getDataAsCsv()`, `getDataAsTsv()` and
  `copyToClipboard()` do the same from code, and take a `rows` option:
  `filtered` for the rows the filter kept, `all` for every row the grid holds,
  `selected` for the selection. Neither `filtered` nor `all` needs anything
  selected, and both keep the sort.

  The line between the first two is the filter alone. Both include the children of
  a collapsed group, because collapsing is a way of looking at the data rather
  than a statement about which rows exist.

  What comes out is what is on screen rather than what is underneath: rows in
  projection order, so a filter and a sort are respected, and each cell through
  its own `valueFormatter`, so a price copies with the decimals it was shown with.
  Fields containing the delimiter, a quote or a newline are quoted — not a corner
  case here, since a formatted size carries thousands separators and would
  otherwise split into three columns and shift every column after it.

  Standalone. It composes with selection through a declared capability rather than
  a dependency: a selection module says what is selected, and the clipboard module
  asks whoever provides that. With no selection module installed it copies the
  projection and nothing breaks.

  Costs 0.7 kB gzipped, and the bundle-composition check covers it, so it stays
  out of a build that does not import it.

### Patch Changes

- 86b8b98: Stop publishing the `development` export condition.

  The workspace resolves its own packages through a `development` condition
  pointing at TypeScript source, so one package importing another gets source
  rather than a stale `dist`. That condition was being published, and `src` is not
  in `files` — so any consumer whose bundler sets `development`, which Vite does
  in dev, resolved to a file that was never shipped:

  ```
  Failed to resolve entry for package "@lime-soda/grid"
  ```

  `publishConfig.exports` now strips it at pack time. This affected every subpath
  of `@lime-soda/grid` and the entry point of `@lime-soda/button`.

## 0.1.0

### Minor Changes

- 004aa74: Give selection a single accent at the theme level.

  `theme.color.accent` is the colour of a control in its selected state, and
  `theme.color.accentSubtle` the wash behind a selected row. Both follow the
  primary by default, so retargeting selection across every component is one
  value rather than a hunt.

  The token stylesheet also sets `accent-color` on `:root`. That is the one thing
  a custom property cannot do on its own — nothing else paints the tick inside a
  native checkbox or the thumb of a range — so an application's own form controls
  now match the components without wiring anything up per control.

  The grid picks both up. Its checkbox was borrowing `--grid-focus`, which meant a
  ticked box was the focus-ring colour: a ring says "the keyboard is here" and an
  accent says "this is on", and they should not be the same statement. Its
  selected-row wash was mixed from the info blue and is now the accent, at 12% in
  light and 22% in dark — one figure does not read in both. Text over a selected
  row clears AA either way, at 16.8:1 and 14.0:1.

- 216ebd5: Rename the package to `@lime-soda/grid` and the elements to the `ls-` prefix.

  The grid was developed in a separate repository as `flow-grid` and reached
  0.2.0 there, but the release never published: npm normalises `flow-grid` to
  `flowgrid`, which is taken. Publishing under a scope removes the collision, and
  the design system's scope is where the grid belongs — it is a web component
  alongside `@lime-soda/button`.

  Everything user-facing moves with it, so that a consumer sees one vendor rather
  than two:

  - elements: `<flow-grid>` → `<ls-grid>`, and likewise `ls-grid-instance`,
    `ls-grid-row`, `ls-grid-cell`, `ls-grid-header-cell`
  - classes: `FlowGrid` → `Grid`, `FlowRow` → `GridRow`, `FlowCell` → `GridCell`,
    `FlowInstance` → `GridInstance`, `FlowHeaderCell` → `GridHeaderCell`
  - events: `flow-grid-ready` → `ls-grid-ready`, `flow-sort-changed` →
    `ls-grid-sort-changed`, and the rest of the `flow-*` events
  - custom properties: `--flow-*` → `--ls-grid-*`
  - theme: `flow-grid/themes/flow-grid.css` → `@lime-soda/grid/themes/grid.css`

  `FlowLayoutEngine` and the `@lime-soda/grid/flow` entry point keep their names:
  they refer to the horizontal flow layout, which is still what they do.

  Since 0.2.0 was never published there is no upgrade path to write — nothing
  downstream can be on the old name.

- f603a80: Default to a trading density, and set figures in tabular widths.

  Rows are 24px rather than 32px, cells 12px and headers 11px, so a monitor holds
  roughly a third more instruments.

  `numericVariant` is a new theme token, resolving to `tabular-nums slashed-zero`.
  Tabular widths mean every digit takes the same advance, so a column of prices
  aligns on the decimal without being set in a monospace face, and a number does
  not visibly reflow as it ticks. The slashed zero is for instrument codes, where
  `0` and `O` sit next to each other. It replaces a hard-coded
  `font-variant-numeric: tabular-nums` in the cell, so it is now themeable and
  documented in the manifest like every other token.

- 786da6d: Let a modified click select, so a pointer can always reach selection.

  `checkboxColumn` defaults on and `clickToSelect` defaults off, which together
  left a grid configured with no checkbox column selectable by keyboard and inert
  to a mouse — the pair of defaults was reachable, and broken, without setting
  anything unusual.

  Ctrl-click, or Cmd-click on macOS, now selects whatever `clickToSelect` says.
  That keeps the plain click free to mean something else in the application —
  opening a detail panel, say — which is why the option stays off by default, and
  it means the option never has to be turned on merely to make selection possible.

  `clickSelects` still reports the plain click alone, since a range module reads
  it to decide whether to agree with row clicks.

- e50b72d: Take theming from the design system rather than from a stylesheet of its own.

  Every `--grid-*` property is now a design token declared in
  `support/tokens/components/grid.json` against the semantic tier, so the grid
  inherits the palette, the spacing scale and the light/dark pair the rest of the
  system uses. The host adopts those declarations the way the button does.

  Breaking, though nothing is published on the old name:

  - Custom properties are `--grid-*`, not `--ls-grid-*`, matching the convention
    that names them after the element minus its `ls-` prefix
  - `@lime-soda/grid/themes/grid.css` is gone, and with it the
    `prefers-color-scheme` block and the `data-ls-grid-theme` override. Light and
    dark now follow `color-scheme`, because the semantic tier resolves through CSS
    `light-dark()`
  - An application must load `@lime-soda/tokens/variables.css`. The grid used to
    carry a literal fallback for every colour and size; those are gone, so the
    tokens are the only source of its appearance

  The `theme` option is unchanged: a `GridTheme` object still overrides any token
  on the host, and is still validated against the same schema. A test now checks
  that schema against the design tokens themselves, in both directions, so a token
  cannot exist on the type with nothing behind it or in the design system with
  nothing reading it.

  The published manifest describes the elements for the first time — they are
  registered imperatively rather than with a decorator, so the analyser had no tag
  names to find — and `ls-grid` documents all 27 themeable properties with their
  descriptions and defaults.

- 7b8ad6b: Add `colSpan`, and define what a column function is given.

  `colSpan` takes a number or a function and is resolved per row, because that is
  where the answer lives: a group heading spans the grid and the instrument in the
  same column beneath it does not. Covered columns render no cell, the spanning
  cell carries `aria-colspan`, and arrow navigation steps over the span rather
  than stopping inside a cell that was never drawn — the renderer and the focus
  controller resolve spans through the same function so they cannot disagree.

  Column function contexts are now three tiers rather than two ad-hoc shapes:
  `CellValueContext` (data, node, column) for `valueGetter`, which sort and filter
  call during projection where no laid-out row exists; `CellFormatContext` adds
  the resolved value; `CellContext` adds the row, for anything running at render
  time, which is what makes per-row decisions like `colSpan` possible.
  `ValueGetterParams` and `ValueFormatterParams` remain as deprecated aliases.

  `cellClass` is gone. It was declared on `ColumnDef` and never read by anything,
  and a class on a cell cannot be reached by page CSS in any case — `::part(cell)`
  is the way to style structure now that parts are forwarded.

- f603a80: Repoint the base theme at trading interfaces.

  The palette was a bright green and a bright pink — opinionated, and hard to sit
  in front of all day next to coloured market data. The primary is now a muted
  teal and the secondary a warm taupe, with a neutral grey ramp in place of the
  blue-tinted one, so the chrome stays out of the way of the data on top of it.

  Every foreground and background pairing in the semantic tier now clears WCAG AA
  in both modes, the tightest at 5.48:1. The old white-on-green was 2.27:1. Part
  of the fix is that the accent label inverts between modes — white on the darker
  light-mode teal, near-black on the lighter dark-mode one — because white on a
  light accent cannot pass. The button's Storybook accessibility check is back to
  failing the build rather than merely reporting.

  Everything is a step denser, which is the point of a trading surface: 13px body
  text where it was 16px, component spacing from 2px to 16px where it was 4px to
  32px, and tighter corner radii.

  Breaking: `color.green` and `color.pink` no longer exist, and every `theme.*`
  value has moved. Anything referencing the primitives by name needs updating;
  anything referencing the semantic tier keeps working and simply looks different.

- 2593a93: Make arrow-key navigation part of core rather than an optional module.

  The grid announces `role="grid"`, and the ARIA pattern for that role requires
  arrow navigation: assistive technology tells the user this is a grid and that
  arrows move around it. With navigation in an optional module, a default grid
  made that announcement and then ignored every arrow — an incorrect
  announcement, not a missing convenience.

  Core now handles the four arrows, Tab in reading order, and Escape. Tab is here
  for a separate reason: it is allowed to run out at either end so focus leaves
  the grid, and a grid you cannot Tab out of is a keyboard trap under WCAG 2.1.2
  whatever role it claims.

  The keyboard module keeps everything the pattern lists as optional — Home and
  End, the page keys, instance jumps, and the skip-row predicate — and is still
  offered every key first, so installing it replaces the floor rather than
  competing with it. Nothing changes for a grid that already imports it.

  Core grows 0.2 kB gzipped. The module still costs 0.6 kB.

- 1f65a00: Close the last gaps between the two components' theming.

  The button's focus ring was two hard-coded widths and a colour borrowed from the
  primary variant; it is now `--button-focus-width`, `--button-focus-offset` and
  `--button-focus-color`, with the disabled opacity tokenised alongside. No
  literal values remain in either component's styles.

  The grid's nine control knobs — expander size, sort indicator and badge sizes,
  filter input width, padding and font size, instance border width and disabled
  opacity — were literals inlined as `var()` fallbacks, which made them the only
  part of its appearance the design system could not reach. They are design tokens
  now and part of the public `GridTheme`, which grows from 27 to 36 tokens. The
  test that keeps the schema and the design tokens in step covers them, so the
  exemption list they used to sit on is gone.

### Patch Changes

- c061be6: Document the parts and events in the manifest.

  `::part()` is the supported way to restyle structure and the manifest is what
  the MCP server and editor integrations read, so the grid publishing sixteen
  reachable parts and describing none of them meant nobody could find them. The
  analyser reports what `@csspart` and `@fires` tags tell it, and the grid had
  neither.

  `ls-grid` now documents all sixteen parts and eight events. Child elements carry
  their own, and the host repeats the full set deliberately: a consumer writes
  `ls-grid::part(cell)`, never `ls-grid-row::part(cell)`, so the host is where the
  whole list belongs.

  Four tests keep it honest, in both directions — every rendered part is
  documented, everything forwarded is documented, nothing documented has been
  renamed away, and the host lists the complete set. They read the source rather
  than the built manifest so they pass on a clean checkout.

- 05050dd: Fix keyboard navigation in the stacked layout when focus is in the header.

  The key handler was bound to the scroller, and the stack renders its header in
  chrome above the scroller rather than inside it. So arrowing up into a stacked
  header left focus somewhere no key could reach: the body navigated, the header
  was inert. It is bound to the host now, so no part of the grid can sit outside
  the handler, whatever chrome is added later.

- c893589: Make `::part` actually reach the grid's internals.

  The README has always listed parts as the way to restyle structure, but `part`
  does not cross a shadow boundary on its own — each host in between has to
  forward it with `exportparts`, and nothing did. So `ls-grid::part(scroller)` and
  `::part(instance)` worked, being in the grid's own shadow root, while
  `::part(cell)`, `::part(row)`, `::part(header-cell)`, `::part(cell-content)` and
  every module part silently matched nothing.

  Forwarding now runs the whole chain — grid → instance → row → cell, and out of
  cell renderers, which are a shadow root each again. Rows gain a `row` part,
  which they never had.

  Modules declare their part names through a new optional `parts` on the module
  contract, because the elements that forward them render before any module
  markup exists. `tree-expander`, `sort-indicator`, `filter-input` and
  `selection-checkbox` are reachable as a result.

  Seven browser tests style the grid through the host exactly as a consumer would
  and read the result off the element, one per depth, so a broken link in the
  chain fails rather than going quiet.

- 7f573d4: Make the focus ring its own semantic token, and the same colour in both
  components.

  `theme.color.focus` is blue — `color.blue.600` in light, `400` in dark. It stays
  deliberately apart from the accent: an accent says "this is selected" and a ring
  says "the keyboard is here", and a keyboard user needs to tell those apart on
  the same row.

  It also stops both components borrowing a semantic that means something else.
  The grid reached through `theme.color.info`, so restyling an informational
  banner would have moved every focus ring; the button reached through the primary
  and so had a teal ring where the grid had a blue one. Both now point at the same
  token.

  The ring clears the WCAG 2.2 non-text threshold of 3:1 everywhere it lands:
  5.17:1 on the page, 4.95:1 on a raised surface and 4.37:1 on a selected row in
  light mode, and 7.83 / 6.97 / 5.74 in dark.

- 4660828: Reference tokens through the generated module rather than by writing the
  property names out, matching how the button consumes its own:
  `${tokens.borderSubtle}` instead of `var(--grid-border-subtle)`, 56 references
  across eight files.

  The output is identical — the token exports are `css` literals holding exactly
  that `var()` — but a mistyped name is now a compile error rather than dead CSS,
  and the name is written once instead of once per use.

  Raw `var()` remains only for the internal geometry a component sets and reads
  itself, which has no token behind it: instance width and height, the column
  template, spacer and sticky heights, scroll offset, scrollbar width and tree
  depth.

- 2edb37b: Memoise the `exportparts` value instead of rebuilding it per cell.

  Forwarding parts across the shadow boundaries means an `exportparts` string on
  every row, cell, header cell and cell renderer. It was recomputed on each of
  them on every render — a `flatMap` for the module parts, then a `Set`, a spread
  and a `join` — even though the result changes only when the module set does. A
  ticking cell rebuilt the identical string every frame.

  The registry now hands back an identity-stable array of module parts, and the
  string is cached against it, so a render after the first is a `WeakMap` lookup.
  Tests pin it by identity rather than equality, since a correct-but-rebuilt
  string would pass an equality check and still allocate.

- decdf55: Fix focus and arrow keys on the stacked layout's pinned group band.

  The band is a copy of rows that are also in the body, drawn over them. It was
  built as an instance with an id of its own — `${id}-sticky` — which the layout
  did not contain, so a click on one of its cells put focus at a position the
  focus controller could not locate. Every arrow key afterwards went unhandled,
  which meant the browser scrolled the body instead of the grid moving, and a
  group row reached with the keyboard showed no ring because the ring was on the
  body row hidden underneath the band.

  The band now carries the same id as the instance it echoes, so a position taken
  from it is a real one, and a new `pinned` flag keeps its cells out of the tab
  order — the rows it mirrors are already in it. As a side effect the band shows
  the focus ring for the row it covers, which is the visible element.

- Updated dependencies [004aa74]
- Updated dependencies [7f573d4]
- Updated dependencies [f603a80]
  - @lime-soda/tokens@0.2.0

## Before publication

The grid was built in a separate repository under the name `flow-grid` and
versioned to 0.2.0 there, but no release ever reached a registry: npm
normalises `flow-grid` to `flowgrid`, which is taken. Those versions are
development history, kept here because the changes are real, and numbered
separately from the published ones above — which start at 0.1.0, this
package's first actual release.

### 0.2.0

#### Minor Changes

- 167e74e: Report the grid's shape to assistive technology, and treegrid for tree data

  The roles were there — `grid`, `row`, `columnheader`, `gridcell` — but none of
  the counting attributes, which matter more here than in a conventional grid
  because rows are spread across instances. Without them a reader is told only
  about the markup that happens to exist.

  The grid carries `aria-rowcount` and `aria-colcount` describing the whole data
  set; each instance is a `rowgroup` labelled with the rows it holds; rows carry
  `aria-rowindex` giving their place in the data rather than in the panel drawing
  them; and cells and header cells carry `aria-colindex`.

  The repeated header and a group heading re-emitted atop a continuation are
  hidden from readers — both are content that has already been read, and counting
  them would make the numbering disagree with itself.

  With `TreeModule` installed the role becomes `treegrid`, and rows carry
  `aria-level` and `aria-expanded` — the latter on the row, where a treegrid looks
  for it, rather than only on the expander button. The module declares the role
  through a new `provideGridRole` capability; core cannot infer it without reading
  a hierarchy convention it does not own.

  Rows are laid out with `subgrid` rather than `display: contents`, so a row
  carrying `role="row"` is a real element rather than one with no box.

- 5a5cfc7: Give each layout its own entry point, and keep the root free of side effects

  The root entry registers nothing and provides no layout. Importing a type,
  subclassing an element or swapping one through an import map cannot put a grid
  in the custom element registry as a consequence.

  A working grid comes from an entry that provides one, and each registers the
  elements so a single import is enough:

  - `flow-grid/flow` — the horizontal layout
  - `flow-grid/stack` — the vertical layout
  - `flow-grid/layouts` — every layout, switchable through `layout`

  The grid controller no longer names both engines and picks with a ternary; an
  entry point registers what it provides, and asking for a layout that was not
  registered throws, naming the import that would provide it.

  Choosing one layout saves about 0.3 kB gzipped. The engine is excluded; the grid
  element's own stack chrome is a branch inside a class rather than a separate
  module, so it stays either way.

- f288064: Let modules declare selection behaviour instead of installing it

  `SelectionModule` exposed setters that other modules called to replace its
  behaviour, passing their own id along so a clash could be reported. That put the
  wiring in the wrong place: a module reached into another module, the outcome
  depended on registration order, and the id was a string that had to agree with
  the module it named.

  Behaviour is now a property of the module. `TreeSelectionModule` implements
  `provideSelectionMembership()` and `RowRangeModule` implements
  `provideSelectionRange()`; core selection looks for the module that provides
  each, and refuses to start when two provide the same one, naming both.

  `ModuleContext` gains `getModules()`, which is what makes finding a capability
  possible without knowing an id in advance.

  Core still answers both questions when nothing provides them, so plain row
  selection remains a single module.

- 4e5c4ef: Register elements explicitly instead of on import

  Importing `flow-grid` no longer defines the custom elements. Call
  `defineElements()`, or import `flow-grid/layouts`, which does it for you.

  Importing a class now gives you the class and nothing else — no registration,
  and no sibling elements dragged in behind it — so an element can be subclassed,
  rendered in a test, or substituted through an import map without a grid
  appearing in the registry as a consequence.

  `sideEffects` was also declared as `false`, which was untrue: bundlers took it at
  its word and dropped the entry outright, leaving a 105-byte bundle with no
  elements defined and nothing rendered. It now lists the files that really do have
  side effects, and two bundle tests hold this in place.

- 4e5c4ef: Make focus visible, reachable and skippable

  The focus ring was `:focus-visible`, which by design never matches a mouse click,
  so a clicked cell was genuinely focused — arrows moved from it, screen readers
  followed it — while looking exactly like an unfocused one. The grid tracks focus
  itself and now paints from its own state. The grid also gained a tab stop, so it
  can be reached by keyboard at all.

  Arrow keys reach header cells, but only backwards: up from the first row enters
  that instance's header, while down and forwards always land on data.
  `CellPosition` gains a required `section` of `'header'` or `'body'`.

  `KeyboardModule` accepts a `skipRow` predicate for rows to pass over rather than
  land on. The predicate always comes from the consumer — there is deliberately no
  `skipParentRows` flag, which would require the module to know what a parent row is.

  The rightmost column no longer has its focus ring clipped: an instance is sized
  to its columns, and its border is now added around that rather than eaten out of
  it.

- c9dbf82: Rename the package to `flow-grid`

  `@flow-grid/core` held the whole grid — tree, sort, filter, selection, keyboard
  and cell-flash — which made the name a contradiction: "core" reads as the
  minimal thing, and it was the shipping unit.

  The package is now `flow-grid`, and "core" means what it always meant: the `.`
  entry, the grid with no modules installed.

  ```ts
  import 'flow-grid/layouts';
  import { TreeModule } from 'flow-grid/tree';
  ```

  Nothing else moves. The entry points, their contents and the tree-shaking are
  unchanged; `@flow-grid/core` was only ever published at 0.1.0 and should be
  treated as deprecated.

- 4e5c4ef: Split selection into row selection, tree selection and row ranges

  `SelectionModule` is now flat by construction: a set of selected row ids where
  every row stands for itself. Hierarchy and spans arrive as separate modules
  through two published seams, so a grid pays only for what it uses.

  - Group selection — ticking a category selecting its instruments, indeterminate
    state, membership surviving collapse — moves to `TreeSelectionModule` from
    `flow-grid/selection/tree`, and `groupSelectsChildren` moves to its
    options.
  - Shift-click spans move to `RowRangeModule` from
    `flow-grid/selection/row-range`. Without it, shift is a plain click.

  Row clicks now follow the desktop conventions: a plain click replaces the
  selection, Ctrl or Cmd adds to it, and Shift extends from the anchor. Checkbox
  clicks still accumulate without a modifier, which is the distinction between the
  two affordances. `selectionWithoutKeys` restores an accumulating plain click for
  touch devices.

  The checkbox column is no longer derived from `mode`. It defaults on in either
  mode and is turned off only by asking; the header select-all never appears in
  single mode. Space or Enter selects the focused row from the checkbox cell.

- 4e5c4ef: Hold the row order while values tick

  A sorted grid no longer re-orders as values change. Sorting by price on a live
  feed used to stream rows past the pointer, so the row being reached for had moved
  by the time the click landed.

  The order is recomputed where a reorder is not a surprise: when rows are added or
  removed, when the sort model changes, and on the new `api.refreshSort()`, which
  re-orders against current values without touching the model. Pass
  `resortOnValueChange: true` to `SortModule` for the previous behaviour.

  A tick now costs the same sorted as unsorted, since the projection is not
  invalidated at all.

- 7568b8e: Move a cell at a time on Tab

  Tab left the grid entirely: the roving tabindex makes it one tab stop, so the
  first press moved focus past the whole thing.

  Tab now walks cells in reading order — along the row, on to the next, into the
  next instance, taking in each header where reading order puts it — and
  Shift-Tab reverses it. At either end the key is deliberately left unhandled so
  focus leaves the grid; a grid that cannot be tabbed out of is a trap.

  `skipRow` does not apply to Tab. It says where the arrows come to rest, and a
  row Tab could not reach would be a row no keyboard could reach.

- ecf5b39: Read the tree selection hierarchy only from the data

  `TreeSelectionModule` carried two complete implementations of the same idea: one
  derived from the projection, one from the store. The projection-derived path
  came first and was kept as a fallback for consumers who had not supplied
  `getParentId` — but it was the one that could not tell a filtered row from a
  collapsed one, and it needed a remembered-membership map to paper over the
  difference.

  `getParentId` is now required, and the projection path is gone with everything
  that propped it up: the leaf index, the ancestor cache, the remembered leaves,
  the store subscription that pruned them and the projection subscription that
  filled them. The module is a third smaller and has one answer to every question
  instead of two.

  The projection is still consulted for two things it genuinely owns: whether a
  row passed the filter, and what `meta` an `isSelectable` predicate is shown.

  Leaves now come back in data order rather than in whatever order the traversal
  happened to pop them.

- 99db74d: Rename group selection to tree selection

  `GroupSelectionModule` becomes `TreeSelectionModule`, and
  `flow-grid/selection/group` becomes `flow-grid/selection/tree`.

  The module only ever understood tree data, where every row is a record in the
  store with an id of its own — the parent included. That is why `getParentId`
  maps a record to another record, and why a parent can be selected, remembered
  and reported like any other row.

  Rows produced by _grouping_ are a different shape: synthetic, standing for an
  aggregate that was never in the store, with membership following from a grouping
  key rather than a parent. Calling this one "group selection" invited the two to
  be conflated, and a grouping module will need its own answer.

  `GroupSelectionScope` becomes `TreeSelectionScope`; the scope values are
  unchanged.

- 71514cf: Give tree selection three scopes instead of a boolean

  `TreeSelectionModule`'s `groupSelectsChildren` boolean becomes `scope`, which
  says what a group row actually stands for:

  - `self` — the group row alone, standing for nothing but itself.
  - `children` — every descendant in the data, including rows the current filter
    has hidden. Requires `getParentId`, because hidden rows are absent from the
    projection entirely and the hierarchy has to be read from the data.
  - `filteredChildren` — the descendants currently projected. The default, and
    what the old `true` meant.

  The boolean could not express the difference between the last two: it was always
  scoped to the projection, so there was no way to say "tick the category, and mean
  the whole category" under an active filter.

  `filteredChildren` stays the default because it is the conservative one — it can
  only ever select rows the user can see, so a filtered view cannot quietly put
  hidden rows in a basket.

- 57c1556: Type grid state per module

  `getState()` returned `Record<string, unknown>`, so persisting and restoring a
  grid meant handling an untyped blob — even though a module already owns its
  slice at runtime, keyed by module id.

  State is now contributed the way API methods and column options are: a module
  augments `GridState` with the slice it owns, so `state.sort` exists and is typed
  when `flow-grid/sort` is imported and does not compile without it.

  No runtime change. The slices, their contents and the round trip are exactly as
  they were; this describes them in the type system.

#### Patch Changes

- 9cce1a2: Check accessibility with axe, and fix what it found

  The ARIA work was written by reading the specification and checking attributes,
  which finds what you thought to look for. axe checks the rules that exist —
  including how roles must nest — and immediately found a critical one:
  `aria-required-children`.

  The scroller carried `aria-label="Data grid"`, from when each instance was its
  own grid. A labelled `div` is exposed rather than passed through, so it stood
  between the grid and its rows as a child a grid may not have — every row was
  inside something the grid did not officially contain. The label belongs on the
  grid itself, which is where it is now.

  The browser suite runs axe over a plain grid, a treegrid, one with sorting and
  selection installed, and one with a collapsed group.

- 34308fa: Resolve workspace types from source, so a clean checkout checks

  `pnpm check` passed locally and failed in CI with 49 unresolved-module errors.
  TypeScript was following the `types` condition into `dist`, which exists on a
  machine that has built before and not on a fresh checkout — so the check was
  really testing whether stale output happened to be lying around.

  `customConditions: ["development"]` points workspace resolution at the source
  the exports map already offers, so typechecking and type-aware linting need no
  build. The published `types` are unchanged, and `build` still emits and
  validates declarations.

- 330d0aa: Tell a collapsed group apart from a filtered one

  `TreeSelectionModule` read membership off the projection, which hides two
  unrelated things: rows the filter excluded, and rows a collapsed group is not
  drawing. Only the first were ever excluded by anything.

  A group collapsed before it had been opened stood only for itself, so clicking
  it selected the category's own id — `getSelectedRows()` returned something that
  was not an instrument, while the checkbox showed a confident tick.

  Supplying `getParentId` now fixes this for every scope, not just `children`: the
  hierarchy comes from the data, and the rows that passed the filter are taken
  from the projection's filter phase rather than from what ended up on screen. So
  `filteredChildren` means descendants that passed the filter, drawn or not.

  Without `getParentId` the previous behaviour stands, since the projection
  genuinely does not contain those rows.

- 81d78a7: Index flat selection membership by row id

  Splitting selection into layers replaced a cached lookup with a linear scan.
  `FlatMembership.leavesOf` is asked what a row stands for once per rendered row,
  so the scan ran per row per render — invisible at the top of a list, and about
  15ms per instance at fifty thousand rows, because the rows on screen in a flow
  grid are the ones furthest along.

  It now keeps a Map keyed on row id, cached against the projection identity in
  the same way every other index in the package is. Twenty renders of an instance
  at fifty thousand rows went from 300ms to under 1ms once the index is built.

  Also replaces two literal NUL bytes in the source with the escape sequence that
  was meant. Behaviour is identical — it is a separator that cannot occur in a row
  id — but the raw bytes made those files read as binary, so `grep` silently
  skipped them.

- 8ab550a: Clear the focus ring when focus leaves the grid

  The grid painted its ring from the remembered focus position and nothing told it
  when focus had gone elsewhere, so a cell went on looking focused while a click
  had moved focus to something else entirely.

  Focus being _inside_ the grid is now tracked separately from _where_ it was, and
  the ring is painted only while both hold. The position survives, so the cell
  remains the grid's tab stop and Tab returns to where you were rather than to the
  first cell.

- a13617f: Make a checkbox and a row extend a range the same way

  Shift-clicking a checkbox always added to the selection, while shift-clicking a
  row cleared it first — two gestures for one idea, behaving differently.

  Both now re-cut the span: drag out to row 6, come back to row 3, and rows 4 to 6
  are given up again. Only the span is given up, so rows picked out separately by
  a plain click or a Ctrl-click survive a shift-click instead of being discarded
  with everything else. Moving the anchor starts a fresh span.

  A shift-click on an already-ticked checkbox is now a range gesture too, rather
  than a toggle that happened to skip the range.

- 6d424e5: Stop the range module inferring hierarchy from `meta.depth`

  `RowRangeModule` read `meta.depth` off the projection to work out whether a
  row's children were on screen — a convention the tree module owns, being read by
  a module that has no business knowing what a hierarchy is. It happened to work,
  and would have misbehaved silently under any module that expressed one
  differently.

  It asks selection instead, through a new `standsFor(rowId)`: the ids a row
  stands for, which is itself unless a membership module says otherwise. A row
  whose ids are themselves on screen adds nothing to a span; a row whose are not
  is the only thing that can stand for them.

  Behaviour is unchanged — clipping a group still takes only what it clipped,
  covering one takes all of it, and stopping at a heading reaches nothing past it
  — and a test now proves it holds under a membership with no depth, no parent
  ids and no tree module at all.

- 2ab19a8: Stop a span selecting a whole group it only clipped

  A range handed every row it covered to selection, which expands a group row to
  all of its children — so a span reaching two rows into a group selected the
  entire group. Crossing a boundary near the end of one category could quietly
  select the whole of the next.

  A span now covers rows. A row whose children are on screen contributes nothing
  beyond the children inside the span, since each of those is in the span in its
  own right. So a range over a whole group still takes the whole group — the same
  set as clicking its heading — while one that clips a corner takes only the corner.

  A collapsed group is unchanged: its contents are hidden behind the heading, so
  the heading stands for them.

- 49dc360: Fix unused code and a text filter over non-primitive values

  Adding a linter turned up several things that had gone unnoticed: two unused
  imports, a dead local, a vestigial `TValue` type parameter on
  `ValueGetterParams`, and a text filter that stringified any value with
  `String(value)` — so a cell holding an object contained the literal
  "[object Object]", and a search for "object" matched every one of them. Values
  with no text form now read as blank.

  `ValueGetterParams` loses its second type parameter. It was never used in the
  interface body: it was meant for `column`, which deliberately broke to `any` to
  keep `ColumnDef` covariant.

### 0.1.0

#### Minor Changes

- d56c21c: Initial release.

  A data grid web component that lays rows out horizontally: each instance is
  filled to the viewport height, then another starts beside it, so one component
  fills a wide monitor without the application building multi-pane UX. Instances
  are virtualised with an IntersectionObserver rather than rows by scroll offset.

  Core is columns, rows and a layout. Everything else — tree data, sorting,
  filtering, selection, cell flash, keyboard navigation — is an additive module
  with its own entry point, and a grid that imports none of them ships none of
  their code.

  A price tick writes one row signal and re-renders the bound cells without
  invalidating the projection or the layout. Both flow and stack layouts ship in
  core.
