---
'@lime-soda/checkbox': minor
'@lime-soda/grid': minor
'@lime-soda/input': minor
---

`addEventListener` knows the components' own events, so `event.detail` has its type:

```ts
grid.addEventListener('ls-grid-selection-changed', ({ detail }) => detail.selected);
```

A grid module's events are known once the module is imported. `ls-grid-layout-changed`,
`LayoutChangedDetail` and `GRID_EVENTS.LAYOUT_CHANGED` are gone: the event was never sent.
