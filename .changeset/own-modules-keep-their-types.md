---
'@lime-soda/grid': patch
---

Fix types going missing when an application adds its own to `GridApi`,
`GridOptions` or `ColumnDef`. Declaring them on `@lime-soda/grid` could hide the
ones the built-in modules add, or be hidden by them, depending on the order of
imports. `GridState` is now exported, so a module can add its own state to it.
