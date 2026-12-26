# @lime-soda/grid

A data grid web component that lays rows out **horizontally**.

Conventional grids scroll rows vertically in a narrow column, so an application
that wants a trader watching several instrument groups at once has to build
multi-pane UX to do it. This one fills an instance to the viewport height, then
starts another beside it. One component fills a wide monitor, and there are no
panes to manage.

Instances are virtualised with an `IntersectionObserver` rather than rows being
virtualised by scroll offset — a fixed-size block either intersects the viewport
or it doesn't, so there is no scroll arithmetic to get wrong.

```
┌─ Instance 0 ──────────┐ ┌─ Instance 1 ──────────┐ ┌─ Instance 2 ──────────┐
│ Instrument   Bid   Px │ │ Instrument   Bid   Px │ │ Instrument   Bid   Px │
├───────────────────────┤ ├───────────────────────┤ ├───────────────────────┤
│ ▾ UK Gilts            │ │ ▾ UK Gilts       ← rep│ │ ▾ German Bunds        │
│   UKT 4% 2030   7k 101│ │   UKT 1% 2041   3k  98│ │   DBR 2% 2032   5k 100│
│   UKT 0% 2031   5k 103│ │   UKT 3% 2050   9k 104│ │   DBR 0% 2035   2k  99│
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
                   scroll →
```

A group that does not fit reappears as a heading atop the continuation, so the
far-right instance still says what you are looking at.

## Install

```sh
npm install @lime-soda/grid
```

## Quick start

```ts
import '@lime-soda/grid/layouts';
import type { ColumnDef, Grid, GridOptions } from '@lime-soda/grid';

interface Quote {
  id: string;
  instrument: string;
  price: number;
}

const columns: ColumnDef<Quote>[] = [
  { field: 'instrument', headerName: 'Instrument', width: 240 },
  { field: 'price', width: 100, valueFormatter: ({ value }) => value!.toFixed(3) },
];

const grid = document.querySelector<Grid<Quote>>('ls-grid')!;
grid.gridOptions = { columns } satisfies GridOptions<Quote>;
grid.rowData = quotes;

// Later, from a market data feed:
grid.api.applyTransaction({ update: [{ id: 'UKT30', instrument: 'UKT 4% 2030', price: 101.25 }] });
```

```html
<ls-grid style="height: 100%"></ls-grid>
```

That is the whole of core: columns, rows, and a layout. No sorting, no
filtering, no hierarchy — those are modules, and a grid that imports none of
them ships none of their code.

Keyboard navigation is the exception, and deliberately so. The grid announces
`role="grid"`, and that role tells assistive technology the arrows move around
it — so the keyboard is core, and a default grid keeps the promise its own role
makes: arrows, Home and End, the page keys, jumps between instances with Ctrl or
Cmd, Tab in reading order, and Escape. The `keyboard` option turns the jumps off
and says which rows to skip.

## Why ticks are cheap

The read path is rows → projection → layout, each step a memoised signal:

```
RowStore ──► RowProjector ──► DisplayRow[] ──► LayoutEngine ──► Instance[] ──► DOM
   │              ▲                                                            │
   │      module projection stages                                 InstanceVirtualizer
   └── per-row signals ─────────────────────────────────────────────────► <ls-grid-cell>
```

A price tick writes one row signal. The bound cells re-render; the projection and
the layout are not invalidated, so neither recomputes. Only _structural_ change —
a row added or removed, a sort key changed, a group expanded, a filter applied —
re-runs the pipeline.

The package's tests assert this directly rather than describing it: after a tick,
`api.getLayout()` returns the **same object** it returned before.

Measured in Chromium, 5,000 rows with six modules installed, 20 updates per
frame: median frame 16.7 ms, zero dropped frames, 6 of 194 instances mounted.

## Entry points

The root entry has **no side effects**: it hands out classes, types and helpers,
registers nothing and provides no layout. That is what lets you import a type,
subclass an element or swap one through an import map without a grid appearing
in the custom element registry as a consequence.

A working grid comes from an entry that provides one. Each registers the
elements, so one import is enough:

| Import                    | Gives you                             |
| ------------------------- | ------------------------------------- |
| `@lime-soda/grid/flow`    | the horizontal layout                 |
| `@lime-soda/grid/stack`   | the vertical layout                   |
| `@lime-soda/grid/layouts` | every layout, switchable via `layout` |

`@lime-soda/grid/layouts` is the plural of the other two and does nothing they cannot:
importing `@lime-soda/grid/flow` and `@lime-soda/grid/stack` together has the same effect,
since each registers its own engine and registering an element twice is a no-op.
It exists because wanting both is common enough to deserve a name.

```ts
import '@lime-soda/grid/flow'; // elements registered, horizontal layout available
import type { ColumnDef } from '@lime-soda/grid'; // no side effect
```

Asking for a layout an entry point did not provide throws, and names the import
that would:

```
Layout "stack" is not available. Import '@lime-soda/grid/layouts' for both layouts,
or '@lime-soda/grid/stack' for this one alone.
```

Choosing a single layout saves about 0.3 kB gzipped — the engine, and little
else. The grid element's own stack chrome is a branch inside a class rather than
a separate module, so it stays either way; excluding that would mean splitting
the element itself. The reason to reach for `@lime-soda/grid/flow` is that it says
what the application does, not that it saves much.

## What a column holds

`valueType` tells the grid what a column contains, which decides two things it
would otherwise be told twice: which edge the value sits against, and how it
reads when nothing formats it.

```ts
columns: [
  { field: 'instrument' }, // text, left, as written
  { field: 'price', valueType: 'number' }, // right, with separators
  { field: 'traded', valueType: 'date' }, // left, the reader's format
  { field: 'settled', valueType: 'boolean' }, // centred, Yes or No
];
```

|           | aligned | reads as                                                  |
| --------- | ------- | --------------------------------------------------------- |
| `text`    | left    | the value, unchanged                                      |
| `number`  | right   | `toLocaleString()` — separators, the reader's format      |
| `date`    | left    | `toLocaleDateString()`, from a Date, an epoch or a string |
| `boolean` | centred | Yes or No                                                 |

Numbers go right so a column of them can be read downwards: digits of the same
magnitude line up, and an outlier is visible without reading a single value.
That only works if the heading goes with them, so it does.

A `valueFormatter` still wins — the default is what to do when nobody said —
and `align` overrides the edge on its own, for the cases the type cannot know:
an account number is held as a number and reads as a label.

Booleans read as words rather than a tick, because a mark that means _false_ by
being absent leaves a screen reader with nothing to announce.

## Arranging columns

Order and width come from the column definitions. To change them, give the grid
new ones:

```ts
grid.api.setColumnDefs(columns);
```

## Getting data out

`@lime-soda/grid/clipboard` copies to the system clipboard and serialises to CSV
or TSV. Ctrl-C — Cmd-C on macOS — copies the selected rows, or every row
the filter kept if none are selected.

```ts
import { ClipboardModule } from '@lime-soda/grid/clipboard';

grid.gridOptions = { columns, modules: [new ClipboardModule<Quote>()] };

// The rows the filter kept, no selection needed
const shown = grid.api.getDataAsCsv({ rows: 'filtered' });

// Every row the grid holds, filter ignored
const everything = grid.api.getDataAsCsv({ rows: 'all' });

await grid.api.copyToClipboard();
```

`rows` says which set to take, and the distinction is deliberate:

|            |                                                          |
| ---------- | -------------------------------------------------------- |
| `filtered` | The rows the filter kept, in sorted order.               |
| `all`      | Every row in the store, in sorted order, filter ignored. |
| `selected` | The selected rows.                                       |

`filtered` and `all` both include the children of a collapsed group: collapsing
is a way of looking at the data, not a statement about which rows there are.

Left unset it takes the selected rows, or the filtered rows if there are none. So Ctrl-C does the obvious thing,
and neither `filtered` nor `all` needs anything selected.

Each cell goes through its own `valueFormatter`, so a price copies with the
decimals it was displayed with rather than as a float. A field containing the
delimiter, a quote or a newline is quoted — not a corner case here, since a
formatted size carries thousands separators and would otherwise split into three
columns.

One case worth knowing: a row can be selected and filtered out, if the filter
was applied after selecting. Those rows are still copied, after the others,
because copying fewer rows than the user picked loses data silently.

It composes with selection without depending on it: a selection module declares
what is selected, and the clipboard module asks whoever provides that. With no
selection module installed it copies the filtered rows and nothing breaks.

## Editing cells

`@lime-soda/grid/edit` edits a cell in place. A column opts in:

```ts
import { EditModule } from '@lime-soda/grid/edit';

grid.gridOptions = {
  columns: [
    { field: 'instrument' },
    { field: 'price', valueType: 'number', editable: true },
    { field: 'size', valueType: 'number', editable: ({ data }) => !data.isGroup },
  ],
  modules: [new EditModule<Quote>()],
};

grid.addEventListener('ls-grid-cell-value-changed', ({ detail }) => {
  save(detail.rowId, detail.colId, detail.newValue);
});
```

Enter, F2 or a double click opens the editor on the current value. Typing over a
focused cell opens it too, and replaces what was there.

| Key while editing | Does                             |
| ----------------- | -------------------------------- |
| Enter             | Commits, and moves down a row    |
| Tab, Shift-Tab    | Commits, and moves across a cell |
| Escape            | Discards                         |

Clicking elsewhere commits. Losing a half-typed value to a stray click is what
people report as a bug, and Escape is there to discard on purpose.

The grid writes an updated copy of the row to its store and sends
`ls-grid-cell-value-changed`, once for each cell whose value is different. A
column with a `valueGetter` has no field to write to, so it needs a
`valueSetter`, which returns the updated row, or `undefined` to refuse:

```ts
{
  colId: 'spread',
  editable: true,
  valueGetter: ({ data }) => data.offer - data.bid,
  valueSetter: ({ data, value }) => ({ ...data, offer: data.bid + Number(value) }),
}
```

`number` columns get a number input, `date` columns a date input, `boolean`
columns a checkbox and the others a text input. Text that is not a number or a date is never saved: the cell keeps the
value it had. Emptying a number or a date sets it to `undefined`.

A date column can hold a `Date`, an epoch or a string. Editing changes the day
and keeps the kind of value and its time. It opens with Enter, F2 or a double
click but not by typing, as a date input cannot be handed a first digit.

A `boolean` cell opens with Enter, F2 or a double click, and Space or a click
changes the box. It saves `true` or `false`. An empty cell stays empty unless the
box is changed.

To use another editor, extend `CellEditorElement` and give the column its tag
name as `cellEditor`. That overrides the value type's.

## Filtering

The filter is a function that says which rows to show. The grid has no filter
controls of its own, so the application draws them. Set it in the config:

```ts
import { FilterModule } from '@lime-soda/grid/filter';

grid.gridOptions = {
  columns,
  modules: [new FilterModule<Quote>()],
  filter: (row) => row.desk === desk,
};
```

or through the api, where `null` shows every row again:

```ts
grid.api.setFilter((row) => row.price > min);
grid.api.setFilter(null);
```

Rows are tested again as they change. If the function reads something outside the
row and that changes, set a new function or call `api.refresh()`. In a tree, a
row that passes keeps its ancestors on screen.

A function cannot be saved, so the filter is not part of `getState()`. Save the
values it was made from, and set it again.

## Spanning columns

A group row usually wants its heading across the grid rather than squeezed into
the first column. `colSpan` says how many columns a cell covers, and takes a
context because the answer is per row — the heading spans, the instruments
beneath it do not:

```ts
{ field: 'instrument', colSpan: ({ data }) => (data.isGroup ? 3 : 1) }
```

The covered columns render no cell, the spanning cell carries `aria-colspan`,
and arrow navigation treats it as one stop. That last part is the reason not to
hide data in a covered column: nothing can reach it.

Group rows carry data in every column without any of this. Hierarchy comes from
the data itself, so a parent is an ordinary row and each column resolves against
it exactly as for a child — there are no synthesised group rows to special-case.
What the grid does not do is aggregate: a group showing the sum of its children
computes that in its own data or a `valueGetter`.

## Modules

Every feature beyond the core is an additive module with its own entry point.

| Import                           | Adds                                                        |
| -------------------------------- | ----------------------------------------------------------- |
| `@lime-soda/grid/tree`           | Hierarchy, expand/collapse, and the repeated group headings |
| `@lime-soda/grid/sort`           | Multi-column sort, comparators, header indicators           |
| `@lime-soda/grid/filter`         | Show the rows that pass a test                              |
| `@lime-soda/grid/selection`      | Row selection, checkbox column, click, Ctrl and Shift-click |
| `@lime-soda/grid/selection/tree` | Makes a parent stand for the rows beneath it, for tree data |
| `@lime-soda/grid/cell-flash`     | Directional flash on value change                           |
| `@lime-soda/grid/clipboard`      | Copy, and CSV or TSV export                                 |
| `@lime-soda/grid/edit`           | Edit cells in place                                         |

```ts
import { TreeModule } from '@lime-soda/grid/tree';
import { SelectionModule } from '@lime-soda/grid/selection';

grid.gridOptions = {
  columns,
  modules: [new TreeModule<Quote>(), new SelectionModule<Quote>()],
  tree: { getParentId: (quote) => quote.groupId, defaultExpanded: true },
  selection: { clickToSelect: true },
};
```

Every module is set the same two ways: under its own key in the options, and with
a method on the api that takes the same value. The core's own `keyboard` option
works the same way, with `getKeyboard()` and `setKeyboard()`.

| Module                | Option          | Api                                       |
| --------------------- | --------------- | ----------------------------------------- |
| `TreeModule`          | `tree`          | `getTree()` `setTree()`                   |
| `SortModule`          | `sort`          | `getSort()` `setSort()`                   |
| `FilterModule`        | `filter`        | `getFilter()` `setFilter()`               |
| `SelectionModule`     | `selection`     | `getSelection()` `setSelection()`         |
| `TreeSelectionModule` | `treeSelection` | `getTreeSelection()` `setTreeSelection()` |
| `CellFlashModule`     | `cellFlash`     | `getCellFlash()` `setCellFlash()`         |
| `ClipboardModule`     | `clipboard`     | `getClipboard()` `setClipboard()`         |
| `EditModule`          | `edit`          | `getEdit()` `setEdit()`                   |

Both replace the settings and do not add to them. To change one and keep the
rest, spread what is there:

```ts
grid.api.setSelection({ ...grid.api.getSelection(), mode: 'single' });
```

What the api has set stays until the option itself changes, so giving the grid
new options to change its row height does not undo it. An option counts as changed
when any setting in it is different. A function written inline is a new one each
time, so keep functions such as `getParentId` outside the code that builds the
options.

An option whose module is not installed is an error, as is one the grid does not
know.

Each module is a separate entry point, so an app pays only for what it imports.
Measured with esbuild, minified and gzipped:

| Imports          | Wire size |
| ---------------- | --------- |
| core only        | 33.8 kB   |
| + cell-flash     | +0.7 kB   |
| + selection/tree | +1.0 kB   |
| + sort           | +2.0 kB   |
| + clipboard      | +0.9 kB   |
| + tree           | +2.7 kB   |
| + selection      | +4.9 kB   |
| + filter         | +0.3 kB   |
| + edit           | +6.8 kB   |
| everything       | 48.6 kB   |

A bundle-composition check in CI asserts that an unimported module leaves no
trace in the output, so this cannot quietly regress.

Importing a module also adds its options and api methods **to the types**. Without
the import, `api.expandAll()` does not exist and does not compile:

```ts
import '@lime-soda/grid/tree';

grid.api.expandAll(); // ✅ typed, because tree is imported
grid.api.setSortModel([/* … */]); // ❌ compile error without /sort
```

The same applies to column options — `comparator` arrives with `/sort`,
`enableCellFlash` with `/cell-flash`.

## Sorting under a live feed

Sorting re-orders when the set of rows changes, when the sort model changes, and
on `api.refreshSort()` — **not** as values tick.

That is deliberate. Sort by price on a live feed and a grid that re-sorts on
every tick streams rows past the pointer: the row being reached for is somewhere
else by the time the click lands, and nothing can be read while it moves. Rows
therefore hold their positions and their cells repaint in place. The projection
is not invalidated at all, so a tick costs no more sorted than unsorted.

The order is recomputed against current values at each of those points, so it is
never far behind, and an application can offer a re-sort explicitly:

```ts
grid.api.refreshSort(); // re-order now, leaving the sort model alone
```

Set `sort: { resortOnValueChange: true }` in the options for data that changes rarely, where an order
drifting out of date is more surprising than one that moves.

## Saving and restoring state

`api.getState()` returns everything worth persisting, keyed by the module that
owns it, and `api.setState()` puts it back:

```ts
localStorage.setItem('grid', JSON.stringify(grid.api.getState()));

grid.api.setState(JSON.parse(localStorage.getItem('grid')!));
```

A module owns its own slice, exactly as it owns its API methods, and contributes
it by augmenting `GridState`. So the shape follows the imports:

```ts
import '@lime-soda/grid/sort';

const state = grid.api.getState();
state.sort; // ✅ typed, because sort is imported
state.tree; // ❌ compile error without /tree
```

| Module      | Slice                              |
| ----------- | ---------------------------------- |
| `sort`      | the active sort, in priority order |
| `selection` | the selected row ids               |
| `tree`      | the ids of the expanded rows       |

Every slice is optional, and a slice belonging to a module that is not installed
is ignored rather than being an error — so a profile saved by a grid with more
features still restores into one with fewer, and picks the rest up again if they
return. Modules with nothing worth persisting contribute nothing: cell-flash is
an animation, and a filter is a function, which cannot be saved.

## Accessibility

The rows are one list however they are arranged, so the grid is the element
holding all of them and its totals describe the **data**, not the markup. An
instance is a group of rows within it, labelled with which rows — so a reader
landing in the middle of a wide grid knows where they are.

| Attribute       | On                | Meaning                                |
| --------------- | ----------------- | -------------------------------------- |
| `aria-rowcount` | the grid          | every row, plus the header             |
| `aria-colcount` | the grid          | the number of columns                  |
| `aria-label`    | each instance     | "Rows 23 to 43" — which rows it holds  |
| `aria-rowindex` | each row          | its place in the data; 1 is the header |
| `aria-colindex` | each cell, header | 1-based column position                |

Two kinds of repetition are hidden from readers, because both are content that
has already been read: the header, which every instance draws but only the first
exposes, and a group heading re-emitted atop a continuation, which already has a
place in the numbering.

With `TreeModule` installed the role becomes **`treegrid`**, and rows carry
`aria-level` and — where a row has children — `aria-expanded`. The role is
declared by the module rather than inferred by core, which would mean reading a
hierarchy convention core does not own.

Rows are laid out with `subgrid` rather than `display: contents`, so a row with
`role="row"` is a real element rather than one with no box.

All of this is checked with [axe](https://github.com/dequelabs/axe-core) in the
browser suite — a plain grid, a treegrid, one with sorting and selection
installed, and one with a collapsed group — rather than by reading the
specification and hoping.

## Keyboard and focus

The grid tracks focus itself rather than relying on the browser's, and paints
the ring from its own state. `:focus-visible` is not enough: it deliberately
does not match a mouse click, so a cell clicked into was genuinely focused —
arrows moved from it, screen readers followed it — while looking exactly like an
unfocused cell.

Exactly one cell is tabbable at a time, so the grid is a single tab stop from
outside. Once inside, **Tab moves a cell at a time** in reading order — along
the row, on to the next, and into the next instance, taking in each header
where reading order puts it. Shift-Tab reverses it.

At either end Tab is left unhandled, so focus leaves the grid rather than being
trapped in it.

When focus leaves, the ring goes with it but the position does not: the cell
stays the grid's tab stop, so Tab returns to where you were rather than to the
first cell. A remembered position is not a focused grid. `skipRow` does not apply to Tab: it says where the arrows come to
rest, and a row Tab could not reach would be a row no keyboard could reach.

Arrow keys reach the **header** too, but only backwards: up from the first row
enters that instance's header, and down or forwards always lands on data. A
header is something you go up to when you want it, and stepping through one on
the way to the next instance's rows would put a stop in the path of the common
movement for the sake of the rare one. Sideways movement and instance jumps stay
in whichever band they started in.

Arrow keys can pass over rows entirely — group headings, separators, whatever a
particular grid treats as scenery:

```ts
const skipRow = ({ meta }: SkipRowParams<Quote>) => meta['hasChildren'] === true;

grid.gridOptions = { columns, keyboard: { skipRow } };
```

The predicate always comes from the consumer. There is deliberately no
`skipParentRows` flag: the grid would have to read `meta.hasChildren` or
`meta.depth` to implement one, and those are conventions belonging to whichever
module built the hierarchy. Keeping the predicate outside is what lets
navigation stay a mapping from keys onto movement.

It applies to movement between rows — arrows, page keys, instance jumps — and
not along one, since that never changes row. Headers are never offered to it. If
everything ahead is skipped the movement is refused and focus stays put, rather
than being left partway through the rows it rejected.

With `SelectionModule` installed, **Space or Enter selects the focused row** from
the checkbox cell — focus sits on the cell, not on the checkbox inside it, so the
key press would otherwise reach nothing. With no checkbox column there is nothing
to aim at, so any cell answers. Space does not scroll the page while the grid has
focus.

## Selection

Selection is two modules, because most grids do not need both.

`SelectionModule` on its own is **flat**: it holds a set of selected row ids,
every row stands for itself, and nothing in it reads hierarchy. That is the
whole model, and it is what a grid of instruments with no grouping should pay
for.

```ts
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';

const getParentId = (quote: Quote) => quote.groupId;

grid.gridOptions = {
  columns,
  modules: [
    new SelectionModule<Quote>(),
    new TreeSelectionModule<Quote>(), // ticking a group ticks its rows
  ],
  treeSelection: { getParentId },
};
```

**`TreeSelectionModule`** makes a parent stand for the rows beneath it. Ticking
a category selects its instruments, a partly selected category reads as
indeterminate, and `getSelectedRows()` returns instruments rather than the
headings above them — what you would send to a basket. It is scoped to the
projection, so selecting a group under an active filter selects the children
that survived it, not the ones hidden behind it.

It is named for **tree data** and not for grouped rows, because the two are not
the same shape. In tree data every row is a record in the store with an id of
its own, the parent included — which is why `getParentId` maps a record to
another record, and why a parent can be selected, remembered and reported like
any other row. Rows produced by _grouping_ are synthetic: they stand for an
aggregate that was never in the store and take their membership from a grouping
key rather than a parent. That will be a separate module.

It does not require `TreeModule`, though it pairs with it: the hierarchy comes
from `getParentId` on the data, never from the screen.

**Shift-click** selects every row from the last one acted on to the one clicked,
as the rows are displayed. It works on a row and on its checkbox. In `single`
mode it is a plain click.

A span covers rows, so crossing into a group selects the rows it crossed and no
more. A group is only taken whole when the span covers all of it — which is the
same set as clicking its heading — or when it is collapsed, since then the
heading is the only representation its contents have.

`TreeSelectionModule` attaches through a published seam, a `SelectionMembership`,
rather than by reaching into selection, so removing it leaves flat selection as
it was. It **declares** what it can do with `provideSelectionMembership()`, and
selection finds the module that provides it:

```ts
import type {
  SelectionHost,
  SelectionMembership,
  SelectionMembershipProvider,
} from '@lime-soda/grid/selection';

class DeskSelectionModule implements GridModule<Quote>, SelectionMembershipProvider {
  readonly id = 'desk-selection';

  provideSelectionMembership(host: SelectionHost): SelectionMembership {
    /* a desk stands for its quotes; host has the rows on screen and isSelectable */
  }
}
```

So the result does not depend on registration order, no module reaches into
another, and two modules providing the same thing is a single, obvious error at
registration:

```
Modules "selection-tree" and "selection-group" both provide selection
membership. A row id can only stand for one thing, so these modules cannot be
installed together.
```

With no such module, every row stands for itself.

```ts
selection: {
  mode: 'multi', // or 'single'
  checkboxColumn: true, // default, in either mode
  checkboxColumnWidth: 28,
  clickToSelect: false, // select by clicking anywhere in the row
  selectionWithoutKeys: false, // plain click adds instead of replacing, for touch
  isSelectable: (rowId, meta) => true,
}
```

With `clickToSelect`, row clicks follow the desktop conventions: a plain click
replaces the selection, Ctrl or Cmd adds to it, and Shift extends from the last
row acted on. A plain checkbox click always accumulates, modifier or not — that
is what a checkbox is for.

Shift works identically on a row and on a checkbox, and both **re-cut** the span
rather than only growing it: drag out to row 6, come back to row 3, and rows 4
to 6 are given up again. Only the span is given up — rows picked out separately,
by a plain click or a Ctrl-click, are not the range's to withdraw and survive
it. Moving the anchor starts a fresh span. Set `selectionWithoutKeys` for touch devices, where there are
no modifier keys and a plain click has to accumulate to be useful.

`mode`, `checkboxColumn` and `clickToSelect` are independent. Single selection
with checkboxes behaves like radio buttons; multi selection without them relies
on `clickToSelect`. The header select-all appears only in multi mode, since
selecting everything is not something single selection can express.

A group row can stand for three different things, set by `scope`:

| `scope`                        | Ticking a category selects            |
| ------------------------------ | ------------------------------------- |
| `self`                         | the category row alone                |
| `children`                     | every instrument in it, hidden or not |
| `filteredChildren` _(default)_ | only those the filter left visible    |

```ts
treeSelection: {
  scope: 'filteredChildren', // the default
  getParentId,
}
```

`getParentId` is required, and is the module's only source of hierarchy. It was
briefly optional, with membership read off the projection when it was missing —
but the projection hides two different things: rows the filter excluded, and
rows a _collapsed_ parent is not drawing. Only the first were excluded by
anything, so a parent collapsed before it had ever been opened stood only for
itself, and clicking it reported the category's own id as though it were an
instrument.

Reading the data instead makes that whole class of question disappear, and
`filteredChildren` means what it says: descendants that passed the filter, drawn
or not. The projection is still consulted for the two things it genuinely owns —
whether a row passed the filter, and the `meta` an `isSelectable` predicate
sees.

`filteredChildren` is the default because it is the conservative one: it can only
ever select rows the user can see, so a filtered view cannot quietly put hidden
instruments in a basket. `children` is the choice when ticking a category is
meant to mean the category itself, whatever happens to be on screen.

`self` makes a group row selectable **in its own right**, standing for nothing
but itself. Its children are then unaffected by it and it is never
indeterminate — the right choice when group rows are real records rather than
headings.

`isSelectable` excludes rows entirely. A row excluded that way is skipped when
its group is selected, and its group can still reach `checked` without it.

## Columns

```ts
interface ColumnDef<TData, TValue> {
  colId?: string;
  field?: string; // supports dot paths: 'quote.bid.price'
  headerName?: string; // defaults to a humanised field name
  width?: number;
  minWidth?: number;
  valueGetter?: (params) => TValue; // computed columns
  valueFormatter?: (params) => string;
  cellRenderer?: string | ((params) => TemplateResult | string);
  cellRendererParams?: Record<string, unknown>;
}
```

Values resolve `valueGetter ?? field` → `valueFormatter` → `cellRenderer`. Sorting,
filtering and cell-flash all work on the _resolved_ value, so a computed column
sorts and flashes on what it displays rather than on some field behind it.

`defaultColDef` applies beneath every definition. To share settings between some
columns only, spread an object into each: `{ ...money, field: 'price' }`.

A column that needs its value type — for a comparator or a typed formatter —
declares it, and still sits in the same array as its siblings:

```ts
import type { ColumnDef, ColumnDefs } from '@lime-soda/grid';

const price: ColumnDef<Quote, number> = {
  field: 'price',
  comparator: (a, b) => (a ?? 0) - (b ?? 0),
  valueFormatter: ({ value }) => (value ?? 0).toFixed(3),
};

const columns: ColumnDefs<Quote> = [{ field: 'instrument' }, price];
```

## Custom cell renderers

Set `cellRenderer` to a custom element's tag name. The element reads its row and
column from context — no props are drilled through:

```ts
import { CellRendererElement } from '@lime-soda/grid';

@customElement('depth-bar')
class DepthBar extends CellRendererElement<Quote, number> {
  render() {
    const width = Math.min(100, (this.value ?? 0) / 100);
    return html`<div style="width:${width}%;background:#22c55e;height:100%"></div>`;
  }
}
```

Because the base class tracks the signals it reads, a renderer repaints when its
own row ticks and stays inert otherwise. A cell using an element renderer drops
its horizontal padding, so the renderer owns the full cell box.

## Theming

Every colour, size, border and duration is a token, and each token is a CSS
custom property. Set the ones you want on the grid:

```css
ls-grid {
  --grid-row-height: 28px;
  --grid-cell-border: 1px dotted #ccc;
  --grid-row-background-selected: rgb(59 130 246 / 18%);
}
```

They reach every cell through its shadow root. The grid declares its own
defaults, so set them on the grid and not on an ancestor, where they have no
effect. A class works as well as the element name, and changing a token later
takes effect straight away.

The defaults come from the design system. Each token is declared in
`support/tokens/components/grid.json` as an alias, so `--grid-focus-color` is
`var(--theme-color-focus)`, and changing the design system's focus colour changes
the grid's. The grid adopts these declarations itself, so there is no stylesheet
to import for them.

Light and dark follow `color-scheme`, because the semantic tier resolves through
CSS `light-dark()`. Set it the way the design system does — `color-scheme: light`
or `dark` on an ancestor — and the grid follows without a switch of its own.

The one thing an application must load is the global token stylesheet, which
defines the semantic tier every component builds on:

```ts
import '@lime-soda/tokens/variables.css';
```

The defaults are sized for a trading desk rather than for reading: 24px rows,
12px cells and an 11px header.

Figures are set with `--grid-cell-numeric-variant`, which resolves to
`tabular-nums slashed-zero`. Tabular widths mean every digit occupies the same
advance, so a column of prices aligns on the decimal without being set in a
monospace face and without a number visibly reflowing as it ticks. The slashed
zero is for instrument codes, where `0` and `O` sit next to each other.

Tokens are named after the part they style:

| Part       | Tokens, each starting `--grid-`                                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grid       | `background` `font-family` `font-size`                                                                                                                                      |
| Cell       | `cell-text` `cell-padding` `cell-border` `cell-numeric-variant`                                                                                                             |
| Row        | `row-height` `row-background-hover` `row-background-selected`                                                                                                               |
| Header     | `header-height` `header-background` `header-text` `header-font-size` `header-font-weight` `header-padding` `header-gap` `header-label-gap` `header-border` `header-divider` |
| Instance   | `instance-background` `instance-placeholder-background` `instance-border` `instance-radius` `instance-gap`                                                                  |
| Focus ring | `focus-width` `focus-style` `focus-offset` `focus-color`                                                                                                                    |
| Flash      | `flash-up` `flash-down` `flash-neutral` `flash-duration` `flash-easing`                                                                                                     |
| Tree       | `tree-indent` `expander-size` `expander-icon-size` `expander-color` `expander-transition`                                                                                   |
| Sort       | `sort-color` `sort-icon-size` `sort-order-font-size` `sort-gap`                                                                                                             |
| Checkbox   | `checkbox-size` `checkbox-color` `checkbox-disabled-opacity`                                                                                                                |

A border is one token holding its width, style and colour, as in CSS.
`header-border` is the line between headings, and `header-divider` the line
between the headings and the rows.

`gridOptions.rowHeight`, `headerHeight` and `instanceGap` take a number of pixels
and override their tokens, for a height that the application works out.

In a module's own stylesheet, use the exports rather than the property names, so
that a renamed token is a compile error:

```ts
import * as tokens from '@lime-soda/tokens/grid';

const styles = css`
  .my-badge {
    border: ${tokens.cell.border};
  }
`;
```

Properties that start with `--_grid-` are measurements the grid passes to its own
styles. Do not set them.

No component uses inline styles — a test walks the source and fails on any, so
every rule is reachable from a stylesheet. Module-contributed markup is styled
the same way: a module ships a `styles` stylesheet that is adopted into the
shadow roots its markup renders in, which is why the tree expander answers to
`--grid-expander-color`.

For structure rather than colour, the elements expose `::part()`: `scroller`,
`instance`, `instance-grid`, `placeholder`, `header-cell`, `header-label`,
`header-slots`, `cell`, `cell-content`, `tree-expander`, `sort-indicator`,
`selection-checkbox`.

## Layouts

```ts
grid.gridOptions = { columns, layout: 'stack' };
```

`flow` (default) is the horizontal layout above. `stack` is a conventional
vertical grid with windowed row virtualisation, for the blotters and dialogs that
want one. Both ship in core and share everything above the layout engine.

## API

```ts
grid.api.applyTransaction({ add, update, remove });
grid.api.setRowData(rows);
grid.api.getRow(id);
grid.api.setColumnDefs(columns);
grid.api.scrollToRow(id);
grid.api.getState(); // everything worth persisting, typed per module
grid.api.setState(state);
```

Events are typed `CustomEvent`s on the host:

| Event                        | From        | Sent when                          |
| ---------------------------- | ----------- | ---------------------------------- |
| `ls-grid-ready`              | core        | The api can be used                |
| `ls-grid-data-changed`       | core        | A transaction was applied          |
| `ls-grid-layout-changed`     | core        | The instances were laid out again  |
| `ls-grid-sort-changed`       | `sort`      | The sort changed                   |
| `ls-grid-filter-changed`     | `filter`    | A filter was set or cleared        |
| `ls-grid-expansion-changed`  | `tree`      | A row was expanded or collapsed    |
| `ls-grid-selection-changed`  | `selection` | The selected rows changed          |
| `ls-grid-cell-edit-started`  | `edit`      | An editor opened                   |
| `ls-grid-cell-edit-stopped`  | `edit`      | An editor closed, committed or not |
| `ls-grid-cell-value-changed` | `edit`      | An edit wrote a value              |

## Writing a module

A module reaches the grid through hooks; it never renders a cell itself, so
several modules can decorate the same cell without fighting:

```ts
import type { GridModule } from '@lime-soda/grid';

export class HighlightModule implements GridModule<Quote> {
  readonly id = 'highlight';

  cellDecorator({ column, value }) {
    if (column.field !== 'price' || (value as number) < 100) return null;
    return { classes: ['rich'], suffix: html`<span>★</span>` };
  }
}
```

Available hooks: `provideColumns`, `transformColumns`, `headerSlot`,
`headerDecorator`, `cellDecorator`, `cellContent`, `rowDecorator`, `onKeyDown`,
`configure`, `apiExtension` and `getState`/`setState`. In `init` a module can add
a projection stage with `context.addStage`.

A module configured by the grid's own options names its key in `optionKey` and
takes the value in `configure`, once before `init` and again when it changes. Its
api setter should do the same thing. Declare them on the package to type them:

```ts
declare module '@lime-soda/grid' {
  interface GridOptions<TData> {
    columnOrder?: readonly string[];
  }
  interface GridApi<TData> {
    setColumnOrder(order: readonly string[]): void;
  }
}
```

### Telling other modules something

A module that needs an answer from another asks every module that has it, never
one by name. Add any of these and the built-in modules use yours:

| Method                             | Says                         | Read by           |
| ---------------------------------- | ---------------------------- | ----------------- |
| `provideSelectedRowIds()`          | which rows are selected      | `ClipboardModule` |
| `provideRowSort(rows, getNode)`    | the order rows are shown in  | `ClipboardModule` |
| `provideRowFilter(rows, getNode)`  | which rows are hidden        | `ClipboardModule` |
| `provideMultiSelection()`          | that several can be selected | the grid          |
| `provideGridRole()`                | that it is a `treegrid`      | the grid          |
| `provideSelectionMembership(host)` | which rows a row stands for  | `SelectionModule` |

To use a module's methods, name it in `dependsOn` and call
`context.getModule<TreeModule<Quote>>('tree')`.

### Replacing what a built-in module draws

- **An icon:** register another under the same name with `registerIcons` from
  `@lime-soda/icon`. The expander is `chevron-right` and the sort arrows are
  `arrow-up` and `arrow-down`.
- **The expander and indent:** set `tree: { treeColumn: null }` and draw your own
  in `cellDecorator`. A row's `meta` has its `depth`, `hasChildren` and
  `isExpanded`, and `toggleExpanded` on the tree module opens it.
- **The checkboxes:** set `selection: { checkboxColumn: false }`, add a column with
  `provideColumns` and fill it in `cellContent`. The selection module has
  `getRowState` and `toggleRowSelected`.
- **An editor:** name your element in the column's `cellEditor`.

### Order of work

Projection stages run in a fixed phase order — `filter` → `sort` → `expand` →
`decorate` — regardless of registration order. Filter and sort therefore operate
on a flat list and need no knowledge of hierarchy, while the tree module's
`expand` stage groups the order they produced. That is why sorting a grouped grid
correctly orders siblings without any of the three modules knowing about the
others.

## Browser support

Modern evergreen browsers. Uses custom elements, shadow DOM, `IntersectionObserver`,
`ResizeObserver`, CSS grid and the Web Animations API.

## Licence

MIT
