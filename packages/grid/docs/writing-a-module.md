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

A module's option, its methods and its saved state all go by its `id`. Take the option in
`configure`, and return the methods from `provideApi`. Then declare both, so that they are
typed:

```ts
import type { GridModule, ModuleContext, ResolvedColumn } from '@lime-soda/grid';

declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnOrder?: readonly string[];
  }
  interface GridApi<TData> {
    readonly columnOrder: ColumnOrderApi;
  }
}

interface ColumnOrderApi {
  moveToFront(colId: string): void;
}

class ColumnOrderModule implements GridModule<Quote> {
  readonly id = 'columnOrder';
  private order: readonly string[] = [];
  private context?: ModuleContext<Quote>;

  init(context: ModuleContext<Quote>) {
    this.context = context;
  }

  configure(order: readonly string[] | undefined) {
    this.order = order ?? [];
    this.context?.invalidate();
  }

  provideApi(): ColumnOrderApi {
    return {
      moveToFront: (colId) => {
        const rest = this.order.filter((other) => other !== colId);
        this.context?.api.setOption('columnOrder', [colId, ...rest]);
      },
    };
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

An application can then set `columnOrder` in the grid options, or call
`api.setOption('columnOrder', order)` and `api.columnOrder.moveToFront('price')`. There is no
need for a method that only sets the option.

`configure` is called before `init`, and again when the option changes. Call
`context.invalidate()` when something changed that affects the rows or the columns, and
`context.requestRender()` when only the look did.

Keys go to the modules in the order they are listed, until the `onKeyDown` of one returns
`true`. To take a key that a built-in module uses, such as Enter from `EditModule`, list yours
before it.

An event is sent with `context.dispatch(type, detail)`. Declare it in `GridEventMap` in the
same way.

## Following the mouse

`context.listen` listens on the grid for as long as the module is in use. It takes the
browser's events and the grid's own, and `api.getCellFromEvent` says which cell one is from:

```ts
import type { GridModule, ModuleContext } from '@lime-soda/grid';

class RowMenuModule implements GridModule<Quote> {
  readonly id = 'rowMenu';

  constructor(private readonly open: (quote: Quote, event: MouseEvent) => void) {}

  init(context: ModuleContext<Quote>) {
    context.listen('contextmenu', (event) => {
      const cell = context.api.getCellFromEvent(event);
      if (!cell?.node) return;
      event.preventDefault();
      this.open(cell.node.data, event);
    });
  }
}
```

The built-in modules use it to edit on a double-click and to select on a click. See
[Clicks and other mouse events](./api.md#clicks-and-other-mouse-events) for what a cell has.

## Resizing and pinning columns

The grid has neither, and a module can add both with `transformColumns`. This one puts a
handle in each heading:

```ts
class ColumnWidthsModule implements GridModule<Quote> {
  readonly id = 'columnWidths';
  private widths: Readonly<Record<string, number>> = {};
  private context?: ModuleContext<Quote>;

  readonly styles = css`
    .resize-handle {
      align-self: stretch;
      width: var(--ls-size-space-4);
      cursor: col-resize;
      touch-action: none;
    }
  `;

  init(context: ModuleContext<Quote>) {
    this.context = context;
  }

  transformColumns(columns: readonly ResolvedColumn<Quote>[]): readonly ResolvedColumn<Quote>[] {
    return columns.map((column) => {
      const width = this.widths[column.colId];
      return width === undefined ? column : { ...column, width, sizing: 'fixed' };
    });
  }

  headerSlot({ column }: HeaderSlotContext<Quote>) {
    return html`<span
      class="resize-handle"
      @pointerdown=${(event: PointerEvent) => this.drag(event, column.colId)}
    ></span>`;
  }

  private drag(event: PointerEvent, colId: string) {
    const handle = event.currentTarget as HTMLElement;
    const heading = (handle.getRootNode() as ShadowRoot).host;
    const start = heading.getBoundingClientRect().width - event.clientX;
    const stop = new AbortController();
    const { signal } = stop;
    event.preventDefault();
    addEventListener('pointermove', (at) => this.resize(colId, start + at.clientX), { signal });
    addEventListener('pointerup', () => stop.abort(), { signal });
    addEventListener('pointercancel', () => stop.abort(), { signal });
  }

  private resize(colId: string, width: number) {
    this.widths = { ...this.widths, [colId]: Math.max(40, width) };
    this.context?.requestRender();
  }
}
```

`sizing: 'fixed'` stops a column with `flex` from filling the space. Give the module
`getState` and `setState` to save the widths. For the keyboard, resize from `onKeyDown` when
`context.focus.focused.get()` has the `section` `header`.

This one keeps columns in place as the `stack` layout scrolls sideways. A cell and a heading
are both inside what scrolls, so `position: sticky` holds them:

```ts
class PinnedColumnsModule implements GridModule<Quote> {
  readonly id = 'pinnedColumns';
  private context?: ModuleContext<Quote>;

  constructor(private readonly pinned: readonly string[]) {}

  readonly styles = css`
    :host(.pinned) {
      position: sticky;
      left: var(--pinned-left);
      z-index: 2;
    }

    :host([role='gridcell'].pinned:not(.ls-grid-cell-selected, .ls-grid-row-hover)) {
      background: var(--grid-instance-background);
    }

    :host(:not(.pinned)) {
      scroll-margin-left: var(--pinned-left);
    }
  `;

  init(context: ModuleContext<Quote>) {
    this.context = context;
  }

  transformColumns(columns: readonly ResolvedColumn<Quote>[]): readonly ResolvedColumn<Quote>[] {
    const isPinned = (column: ResolvedColumn<Quote>) => this.pinned.includes(column.colId);
    return [
      ...columns.filter(isPinned).map((column) => ({ ...column, sizing: 'fixed' as const })),
      ...columns.filter((column) => !isPinned(column)),
    ];
  }

  headerDecorator({ column }: HeaderSlotContext<Quote>) {
    return this.place(column);
  }

  cellDecorator({ column }: CellContext<Quote>) {
    return this.place(column);
  }

  /** How far from the left the pinned columns before this one reach. */
  private place(column: ResolvedColumn<Quote>) {
    const left = this.context!.getColumns()
      .slice(0, Math.min(column.index, this.pinned.length))
      .reduce((total, { width }) => total + width, 0);
    return {
      classes: this.pinned.includes(column.colId) ? ['pinned'] : [],
      customProperties: { '--pinned-left': `${left}px` },
    };
  }
}
```

`scroll-margin-left` is for the keyboard, so that a cell given focus is not left under the
pinned ones. List this module after one that changes widths. In the `flow` layout the pinned columns come first in each block, and
there is nothing to hold.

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

## Adding rows of your own

A stage can add a row that is not in the grid's data. Give it an `id`, a `rowId` and its
`data`, and its columns show it as they do any other. This one puts a total after the rows:

```ts
class TotalModule implements GridModule<Quote> {
  readonly id = 'total';

  init(context: ModuleContext<Quote>) {
    context.addStage({
      id: 'total',
      phase: 'decorate',
      dependsOn: new Set(['size']),
      run: (rows, { store }) => {
        const size = rows.reduce((sum, row) => sum + (store.getRow(row.rowId)?.size ?? 0), 0);
        const data = { id: 'total', instrument: 'Total', size };
        return [...rows, { id: 'total', rowId: 'total', data, meta: { isTotal: true } }];
      },
    });
  }

  readonly styles = css`
    :host(.total) {
      font-weight: var(--ls-font-weight-bold);
    }
  `;

  rowDecorator({ row }: RowContextInfo<Quote>): RowDecoration | null {
    return row.meta?.['isTotal'] ? { cellClasses: ['total'] } : null;
  }
}
```

`:host(.total)` is the cell, as a module's `styles` go inside each one. The row is in the
`decorate` phase, so it stays last however the rows are sorted, and adds up only
those that a filter leaves. `dependsOn` works it out again when a `size` changes, and then only
the total and the row that changed are drawn. With the tree module, `rows` has only the groups
that are open, so add up `store.rows.get()` instead.

The row is there to be read. It can be given focus and its cells copied, but it is not
selected, edited or exported, and `api.getRow` does not find it.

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

To use another module, list its id in `dependsOn` and use its methods and its option as an
application does: `context.api.tree.expandAll()`, or `context.api.setOption('filter', test)`.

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

| Name         | Type                | Description                                                                          |
| ------------ | ------------------- | ------------------------------------------------------------------------------------ |
| `id`         | `string`            | What the module is called. Its option, its methods and its saved state all go by it. |
| `dependsOn?` | `readonly string[]` | Ids of modules that must be registered first.                                        |
| `styles?`    | `CSSResultGroup`    | Stylesheets for the DOM this module contributes.                                     |
| `parts?`     | `readonly string[]` | `part` names this module puts on markup it renders.                                  |

| Method                                                                                              | Description                                                                                                                            |
| --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `configure?(value: unknown): void`                                                                  | Takes the module's option: once before `init`, and again when it is given another.                                                     |
| `init?(ctx: ModuleContext<TData>): void`                                                            | Called when the grid is made, and again if it is put back in the page after being taken out. Keep the context to use later.            |
| `destroy?(): void`                                                                                  | Called when the grid is taken out of the page: stop timers and close connections.                                                      |
| `provideColumns?(): ColumnDefs<TData>`                                                              | Columns the module owns, such as selection's checkbox column.                                                                          |
| `transformColumns?(columns: readonly ResolvedColumn<TData>[]): readonly ResolvedColumn<TData>[]`    | Rewrites the resolved columns, after every module has contributed its own.                                                             |
| `headerSlot?(ctx: HeaderSlotContext<TData>): TemplateResult \| null`                                | Something to draw after a heading's text.                                                                                              |
| `headerDecorator?(ctx: HeaderSlotContext<TData>): HeaderDecoration \| null`                         | Classes and attributes for a heading, and what pressing it does.                                                                       |
| `cellDecorator?(ctx: CellContext<TData>): CellDecoration \| null`                                   | Classes and attributes for a cell, and what to draw around its content.                                                                |
| `cellContent?(ctx: CellContext<TData>): TemplateResult \| null`                                     | Takes over a cell's content, for the one cell being edited.                                                                            |
| `rowDecorator?(ctx: RowContextInfo<TData>): RowDecoration \| null`                                  | Classes and attributes for a row.                                                                                                      |
| `onKeyDown?(event: KeyboardEvent): boolean`                                                         | Handles a key pressed inside the grid. Return true when handled, which stops later modules seeing it and prevents the browser default. |
| `provideGridRole?(): GridRole`                                                                      | How the grid is announced. At most one installed module may say.                                                                       |
| `provideMultiSelection?(): boolean`                                                                 | Whether more than one thing can be selected at a time.                                                                                 |
| `provideSelectedRowIds?(): readonly string[]`                                                       | The selected rows, in the order they were selected.                                                                                    |
| `provideRowSort?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[]`   | Puts any list of rows in the order the grid shows them.                                                                                |
| `provideRowFilter?(rows: readonly DisplayRow[], getNode: GetRowNode<TData>): readonly DisplayRow[]` | Drops from any list of rows the ones the grid is hiding.                                                                               |
| `provideApi?(): object`                                                                             | The module's methods, which become `api.<id>`.                                                                                         |
| `getState?(): TState`                                                                               | What to save. It is under the module's `id` in `api.getState()`.                                                                       |
| `setState?(state: TState): void`                                                                    | Takes back what `getState` gave.                                                                                                       |

<!-- /api -->

`init` is given a context:

<!-- api type ModuleContext -->

| Name    | Type                                    | Description                                                                       |
| ------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| `api`   | `GridApi<TData>`                        | The grid's api, with the methods of the other modules.                            |
| `store` | `GridStore<TData>`                      | The rows the grid was given, and their data.                                      |
| `rows`  | `ReadableSignal<readonly DisplayRow[]>` | The rows the grid shows, in order: filtered, sorted and grouped by the modules.   |
| `focus` | `GridFocus`                             | Focus position and traversal. Core owns the mechanics; modules bind keys to them. |

| Method                                                                                                            | Description                                                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `addStage(stage: ProjectionStage<TData>): void`                                                                   | Registers a projection stage. Removed automatically when the module is destroyed.                                                                  |
| `invalidate(): void`                                                                                              | Re-runs the projection, and repaints. Call after the module's own config changes.                                                                  |
| `requestRender(): void`                                                                                           | Repaints module-contributed headers, cells and rows without re-running the projection. For presentation-only state such as an open filter popover. |
| `getColumns(): readonly ResolvedColumn<TData>[]`                                                                  | Resolved columns, including any contributed by modules.                                                                                            |
| `getModule<T extends GridModule<TData>>(id: string): T \| undefined`                                              | Another module, by its id.                                                                                                                         |
| `getModules(): readonly GridModule<TData>[]`                                                                      | Every registered module, for finding the ones that provide a capability rather than the one with a known id.                                       |
| `listen<K extends keyof HTMLElementEventMap>( type: K, listener: (event: HTMLElementEventMap[K]) => void ): void` | Listens on the grid, until the module is destroyed.                                                                                                |
| `dispatch(type: string, detail: unknown): void`                                                                   | Sends an event from the grid.                                                                                                                      |
| `addTeardown(fn: () => void): void`                                                                               | Something to do when the module is destroyed.                                                                                                      |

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
