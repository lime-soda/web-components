# Writing a module

A module is an object that the grid calls at set points. The built-in ones are made the same
way, and have nothing yours cannot.

This one marks the best prices:

```ts
import { css, html } from 'lit';
import type { CellContext, CellDecoration, GridModule } from '@lime-soda/grid';

class HighlightModule implements GridModule<Quote> {
  readonly id = 'highlight';

  readonly styles = css`
    .highlight-star {
      color: var(--ls-color-text-primary);
    }
  `;

  cellDecorator({ column, value }: CellContext<Quote>): CellDecoration | null {
    if (column.colId !== 'price' || typeof value !== 'number' || value < 100) return null;
    return { suffix: html`<span class="highlight-star">★</span>` };
  }
}

grid.gridOptions = { columns, modules: [new HighlightModule()] };
```

A module adds to a cell and does not draw it, so several can add to the same one. Its
`styles` reach what it draws, which the page's own CSS cannot. Name its `parts` as well, and
the page can style them with `ls-grid::part()`.

## Settings and methods

Name the option in `optionKey`, take its value in `configure`, and return your api methods
from `apiExtension`. Then declare both, so that they are typed:

```ts
import type { GridModule, ModuleContext, ResolvedColumn } from '@lime-soda/grid';

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnOrder?: readonly string[];
  }
  interface GridApi<TData> {
    setColumnOrder(order: readonly string[]): void;
  }
}

class ColumnOrderModule implements GridModule<Quote> {
  readonly id = 'column-order';
  readonly optionKey = 'columnOrder';
  private order: readonly string[] = [];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>) {
    this.context = context;
  }

  configure(order: readonly string[] | undefined) {
    this.order = order ?? [];
    this.context?.invalidate();
  }

  apiExtension() {
    return { setColumnOrder: (order: readonly string[]) => this.configure(order) };
  }

  transformColumns(columns: readonly ResolvedColumn<Quote>[]) {
    const place = (column: ResolvedColumn<Quote>) => {
      const index = this.order.indexOf(column.colId);
      return index === -1 ? this.order.length : index;
    };
    return [...columns].sort((a, b) => place(a) - place(b));
  }
}
```

`configure` is called before `init`, and again when the option changes. Call
`context.invalidate()` when something changed that affects the rows or the columns, and
`context.requestRender()` when only the look did.

An event is sent with `context.dispatch(type, detail)`. Declare it in `GridEventMap` in the
same way.

## Changing which rows are shown

Add a stage in `init`. Stages run in the order `filter`, `sort`, `expand`, `decorate`,
whatever order the modules are in, and each is given the rows the one before returned. So a
filter or a sort works on a plain list, and the tree module groups what is left.

```ts
import type { GridModule, ModuleContext } from '@lime-soda/grid';

class WatchlistModule implements GridModule<Quote> {
  readonly id = 'watchlist';

  init(context: ModuleContext<Quote>) {
    context.addStage({
      id: 'watchlist',
      phase: 'filter',
      run: (rows) => rows.filter((row) => watched.has(row.rowId)),
    });
  }
}
```

`run` is also given `{ store }`, and `store.getRow(row.rowId)` is a row's data. A stage runs when rows are added or removed, and
on `invalidate()`. To run it when values change as well, give it `dependsOn`, a `Set` of the
fields it reads, or `'*'` for any.

## Using elements of your own

Register the elements your module draws in `init`, so that importing it does nothing by
itself. The Lime Soda components each have a function for it, which leaves alone a name
that is already registered:

```ts
import { defineButton } from '@lime-soda/button';

init() {
  defineButton();
}
```

The built-in modules do the same with `ls-icon`, `ls-checkbox` and `ls-input`. To have them
use a version of yours, register it before the grid is given its options.

## Working with other modules

A module that needs to know something asks every module that can say. Have any of these and
the built-in modules use yours:

| Method                             | Says                         | Asked by          |
| ---------------------------------- | ---------------------------- | ----------------- |
| `provideSelectedRowIds()`          | Which rows are selected      | `ClipboardModule` |
| `provideRowSort(rows, getNode)`    | What order rows are shown in | `ClipboardModule` |
| `provideRowFilter(rows, getNode)`  | Which rows are shown         | `ClipboardModule` |
| `provideMultiSelection()`          | That several can be selected | The grid          |
| `provideGridRole()`                | That it is a `treegrid`      | The grid          |
| `provideSelectionMembership(host)` | Which rows a row stands for  | `SelectionModule` |

To call another module's own methods, list its id in `dependsOn` and get it with
`context.getModule<TreeModule<Quote>>('tree')`.

## Replacing what a built-in module draws

- **An icon:** [register another](./theming.md#icons) under its name.
- **The expander and the indent:** set `tree: { treeColumn: null }` and draw them in
  `cellDecorator`. `row.meta` has `depth`, `hasChildren` and `isExpanded`.
- **The checkboxes:** set `selection: { checkboxColumn: false }`, add a column in
  `provideColumns`, and draw them in `cellContent`.
- **An editor:** see [Your own editor](./editing.md#your-own-editor).

## Everything a module can have

Only `id` is needed.

<!-- api type GridModule -->

| Name         | Type                | Description                                                        |
| ------------ | ------------------- | ------------------------------------------------------------------ |
| `id`         | `string`            | What the module is called. No other in the grid can have the same. |
| `dependsOn?` | `readonly string[]` | Ids of modules that must be registered first.                      |
| `optionKey?` | `string`            | The key in `GridOptions` this module is configured by.             |
| `styles?`    | `CSSResultGroup`    | Stylesheets for the DOM this module contributes.                   |
| `parts?`     | `readonly string[]` | `part` names this module puts on markup it renders.                |

| Method                                                                                              | Description                                                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `configure?(value: unknown): void`                                                                  | Takes the value under `optionKey`: once before `init`, and again whenever the config is given a different one. What the api or the reader has changed since is left alone by a config whose value for this key is the same. |
| `init?(ctx: ModuleContext<TData>): void`                                                            | Called when the grid is made, and again if it is put back in the page after being taken out. Keep the context to use later.                                                                                                 |
| `destroy?(): void`                                                                                  | Called when the grid is taken out of the page: stop timers and close connections.                                                                                                                                           |
| `provideColumns?(): ColumnDefs<TData>`                                                              | Columns the module owns, such as selection's checkbox column.                                                                                                                                                               |
| `transformColumns?(columns: readonly ResolvedColumn<TData>[]): readonly ResolvedColumn<TData>[]`    | Rewrites the resolved columns, after every module has contributed its own.                                                                                                                                                  |
| `headerSlot?(ctx: HeaderSlotContext<TData>): TemplateResult \| null`                                | Something to draw after a heading's text.                                                                                                                                                                                   |
| `headerDecorator?(ctx: HeaderSlotContext<TData>): HeaderDecoration \| null`                         | Classes and attributes for a heading, and what pressing it does.                                                                                                                                                            |
| `cellDecorator?(ctx: CellContext<TData>): CellDecoration \| null`                                   | Classes and attributes for a cell, and what to draw around its content.                                                                                                                                                     |
| `cellContent?(ctx: CellContext<TData>): TemplateResult \| null`                                     | Takes over a cell's content, for the one cell being edited.                                                                                                                                                                 |
| `rowDecorator?(ctx: RowContextInfo<TData>): RowDecoration \| null`                                  | Classes and attributes for a row, and what clicking it does.                                                                                                                                                                |
| `onKeyDown?(event: KeyboardEvent): boolean`                                                         | Handles a key pressed inside the grid. Return true when handled, which stops later modules seeing it and prevents the browser default.                                                                                      |
| `provideGridRole?(): GridRole`                                                                      | How the grid is announced. At most one installed module may say.                                                                                                                                                            |
| `provideMultiSelection?(): boolean`                                                                 | Whether more than one thing can be selected at a time.                                                                                                                                                                      |
| `provideSelectedRowIds?(): readonly string[]`                                                       | The selected rows, in the order they were selected.                                                                                                                                                                         |
| `provideRowSort?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[]`   | Puts any list of rows in the order the grid shows them.                                                                                                                                                                     |
| `provideRowFilter?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[]` | Drops from any list of rows the ones the grid is hiding.                                                                                                                                                                    |
| `apiExtension?(): Record<string, unknown>`                                                          | Methods merged onto the GridApi, typed by declaration merging.                                                                                                                                                              |
| `getState?(): TState`                                                                               | What to save. It is under the module's `id` in `api.getState()`.                                                                                                                                                            |
| `setState?(state: TState): void`                                                                    | Takes back what `getState` gave.                                                                                                                                                                                            |

<!-- /api -->

`init` is given a context:

<!-- api type ModuleContext -->

| Name    | Type                                    | Description                                                                       |
| ------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| `store` | `GridStore<TData>`                      | The rows the grid was given, and their data.                                      |
| `rows`  | `ReadableSignal<readonly DisplayRow[]>` | The rows the grid shows, in order: filtered, sorted and grouped by the modules.   |
| `focus` | `GridFocus`                             | Focus position and traversal. Core owns the mechanics; modules bind keys to them. |

| Method                                                               | Description                                                                                                                                        |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addStage(stage: ProjectionStage<TData>): void`                      | Registers a projection stage. Removed automatically when the module is destroyed.                                                                  |
| `invalidate(): void`                                                 | Re-runs the projection, and repaints. Call after the module's own config changes.                                                                  |
| `requestRender(): void`                                              | Repaints module-contributed headers, cells and rows without re-running the projection. For presentation-only state such as an open filter popover. |
| `getColumns(): readonly ResolvedColumn<TData>[]`                     | Resolved columns, including any contributed by modules.                                                                                            |
| `getModule<T extends GridModule<TData>>(id: string): T \| undefined` | Another module, by its id.                                                                                                                         |
| `getModules(): readonly GridModule<TData>[]`                         | Every registered module, for finding the ones that provide a capability rather than the one with a known id.                                       |
| `dispatch(type: string, detail: unknown): void`                      | Sends an event from the grid.                                                                                                                      |
| `addTeardown(fn: () => void): void`                                  | Something to do when the module is destroyed.                                                                                                      |

<!-- /api -->

`context.store` has every row, whatever is filtered out:

<!-- api type GridStore -->

| Name   | Type                                        | Description                                                                                                                                 |
| ------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `rows` | `ReadableSignal<readonly RowNode<TData>[]>` | Every row, in the order given. The same list until rows are added, removed or all replaced, so after an update `getRow` has the newer data. |

| Method                                                                    | Description                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `getRow(id: string): TData \| undefined`                                  | A row's data.                                                                                           |
| `getRowNode(id: string): RowNode<TData> \| undefined`                     | A row's id and data.                                                                                    |
| `has(id: string): boolean`                                                | Whether there is such a row.                                                                            |
| `applyTransaction(transaction: RowTransaction<TData>): TransactionResult` | Adds, updates and removes rows, as `api.applyTransaction` does.                                         |
| `subscribe(listener: (result: TransactionResult) => void): () => void`    | Calls back after rows change, once for all the changes made together. Returns a function that stops it. |

<!-- /api -->

`context.rows` has those shown, in order, each with the `rowId` to look up in the store. Read
it with `context.rows.get()`.

`context.focus` is where focus is, and moves it:

<!-- api type GridFocus -->

| Name      | Type                                   | Description                                          |
| --------- | -------------------------------------- | ---------------------------------------------------- |
| `focused` | `ReadableSignal<CellPosition \| null>` | The cell or heading with focus, or that had it last. |

| Method                                                   | Description                                                            |
| -------------------------------------------------------- | ---------------------------------------------------------------------- |
| `rowAt(position: CellPosition): DisplayRow \| undefined` | The row at a position.                                                 |
| `focus(position: CellPosition \| null): void`            | Moves to a cell or a heading.                                          |
| `moveRow(delta: number): boolean`                        | Moves up or down by rows, on into the next block.                      |
| `moveColumn(delta: number): boolean`                     | Moves left or right by columns, on into the next block.                |
| `moveCell(delta: 1 \| -1): boolean`                      | Moves to the next or the last cell, on into the next row, as Tab does. |
| `movePage(rows: number): boolean`                        | Moves by a page of this many rows.                                     |
| `moveInstance(delta: number): boolean`                   | Moves by whole blocks.                                                 |
| `moveToEdge(edge: FocusEdge): boolean`                   | Moves to an end of the row or of the block.                            |

<!-- /api -->

What `cellDecorator` can return:

<!-- api type CellDecoration -->

| Name                | Type                               | Description                                          |
| ------------------- | ---------------------------------- | ---------------------------------------------------- |
| `classes?`          | `readonly string[]`                | Classes for the cell, for the module's own `styles`. |
| `attributes?`       | `Readonly<Record<string, string>>` | Attributes for the cell.                             |
| `customProperties?` | `Readonly<Record<string, string>>` | CSS custom properties set on the cell.               |
| `prefix?`           | `TemplateResult`                   | Rendered before the cell's own content.              |
| `suffix?`           | `TemplateResult`                   | Rendered after the cell's own content.               |
| `onRendered?`       | `(cell: HTMLElement) => void`      | Called with the cell element after it has updated.   |

<!-- /api -->
