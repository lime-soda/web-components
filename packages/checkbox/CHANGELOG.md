# @lime-soda/checkbox

## 0.2.2

### Patch Changes

- Updated dependencies [ee86189]
- Updated dependencies [ee86189]
  - @lime-soda/tokens@0.5.2
  - @lime-soda/icon@0.2.2

## 0.2.1

### Patch Changes

- Updated dependencies [6f2539c]
  - @lime-soda/tokens@0.5.1
  - @lime-soda/icon@0.2.1

## 0.2.0

### Minor Changes

- cf9271f: **Breaking:** importing the package no longer registers its element. Import `/define` for that:

  ```diff
  -import '@lime-soda/button';
  +import '@lime-soda/button/define';
  ```

  The main entry has the class, and a function such as `defineButton()` to register it when you
  choose. A name that is already registered is left as it is, so two copies of a package on one
  page no longer throw.

### Patch Changes

- af0166b: A `tabindex` on the element is passed on to the input inside it.
- 0aed9f2: The examples in the docs trade soda.
- Updated dependencies [cf9271f]
- Updated dependencies [0c7973c]
- Updated dependencies [0c7973c]
- Updated dependencies [62ee05e]
- Updated dependencies [f809173]
  - @lime-soda/icon@0.2.0
  - @lime-soda/tokens@0.5.0

## 0.1.0

### Minor Changes

- bddd651: Add `ls-checkbox`: ticked, partly ticked and disabled states, styled with
  `--checkbox-*`. `ls-change` can be cancelled by a host that holds the state itself. A `<label>`,
  `aria-label` or `aria-labelledby` names it, and a form submits it under its `name`.
- 2667c83: `addEventListener` knows the components' own events, so `event.detail` has its type:

  ```ts
  grid.addEventListener('ls-grid-selection-changed', ({ detail }) => detail.selected);
  ```

  A grid module's events are known once the module is imported. `ls-grid-layout-changed`,
  `LayoutChangedDetail` and `GRID_EVENTS.LAYOUT_CHANGED` are gone: the event was never sent.

### Patch Changes

- 2667c83: New docs. Each package's README says when to use the component and lists its whole API and
  every token. The grid's are split by feature, in the package's `docs` folder.
- Updated dependencies [2667c83]
- Updated dependencies [bddd651]
- Updated dependencies [bddd651]
- Updated dependencies [242caa6]
- Updated dependencies [bddd651]
- Updated dependencies [e8667a2]
- Updated dependencies [6044fb2]
  - @lime-soda/icon@0.1.0
  - @lime-soda/tokens@0.4.0
