---
'@lime-soda/grid': minor
---

Configure every module the same way: by its own key in the grid's options, and by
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
`SkipRowParams` is exported.
