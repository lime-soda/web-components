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
it — so arrows, Tab in reading order, and Escape are core. A default grid keeps
the promise its own role makes. The keyboard module adds what the ARIA pattern
lists as optional: Home and End, the page keys, jumping between instances, and
skipping rows by a predicate.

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

`@lime-soda/grid/columns` lets the user resize, reorder and pin columns, and
hands you the arrangement back to store.

```ts
import { ColumnsModule } from '@lime-soda/grid/columns';

modules: [new ColumnsModule({ minWidth: 60 })];
```

Each header gains a grip to drag the column and a handle on its trailing edge to
resize it. Both are buttons and both take arrow keys, because a drag is not an
affordance everyone can use and a column ellipsised to nothing is unreadable
rather than merely inconvenient. A column opts out with `resizable: false` or
`reorderable: false`; the whole feature does with the matching module option.

`api.getColumnState()` returns the arrangement and `setColumnState()` restores
it, which is the pair persistence needs.

### Pinning is stack-only

`pinned: 'left' | 'right'` holds a column against an edge while the rest scroll
under it — and does nothing at all in the flow layout, deliberately.

A flow instance is a fixed-width block sized to its own columns, and the
scroller moves between instances. No column ever slides out from under the
viewport, so there is nothing for a pinned one to stay in front of. Rather than
gather it to the edge and fail to hold it there, flow ignores the request
outright: the column stays exactly where it was declared.

## Getting data out

`@lime-soda/grid/clipboard` copies to the system clipboard and serialises to CSV
or TSV. Ctrl-C — Cmd-C on macOS — copies the cell range if there is one, then the
selected rows, then every row the filter kept.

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

|            |                                                                        |
| ---------- | ---------------------------------------------------------------------- |
| `filtered` | The rows the filter kept, in sorted order.                             |
| `all`      | Every row in the store, in sorted order, filter ignored.               |
| `selected` | The selected rows.                                                     |
| `range`    | The [cell range](#cell-ranges), which also narrows the columns to its. |

`filtered` and `all` both include the children of a collapsed group: collapsing
is a way of looking at the data, not a statement about which rows there are.

Left unset it takes the most specific thing the user has marked: a cell range,
then a row selection, then the filtered rows. So Ctrl-C does the obvious thing,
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

`number` columns get a number input, `date` columns a date input and the others a
text one. Text that is not a number or a date is never saved: the cell keeps the
value it had. Emptying a number or a date sets it to `undefined`.

A date column can hold a `Date`, an epoch or a string. Editing changes the day
and keeps the kind of value and its time. It opens with Enter, F2 or a double
click but not by typing, as a date input cannot be handed a first digit.

To use another editor, extend `CellEditorElement` and give the column its tag
name as `cellEditor`. That overrides the value type's.

### Filling down

Ctrl-D — Cmd-D on macOS — copies the top row of the [cell range](#cell-ranges)
down through the rest of it, or fills the focused cell from the row above when
there is no range. `api.fillDown()` does the same. The key is left to the browser
when there is nothing to fill, and `fillDownOnKeyboard: false` turns it off.

## Cell ranges

`@lime-soda/grid/range` selects a rectangle of cells, by dragging, with
Shift-click or with Shift and the arrow keys.

```ts
import { RangeModule } from '@lime-soda/grid/range';

modules: [new RangeModule<Quote>()];

grid.api.getCellRange(); // { rowIds, colIds }, or null
grid.api.clearCellRange();
```

It is separate from row selection, and the two work side by side: one says which
instruments have been picked, the other which block of numbers is about to be
copied. Moving focus out of the rectangle clears it. `ls-grid-cell-range-changed`
is sent as it changes, and `dragToSelect: false` leaves dragging to the page.

### Pasting

The clipboard module pastes into the grid as well as copying from it, when asked
to and when `EditModule` is installed to write the cells:

```ts
modules: [
  new EditModule<Quote>(),
  new RangeModule<Quote>(),
  new ClipboardModule<Quote>({ pasteOnKeyboard: true }),
];
```

It is off by default because a paste writes and a copy does not. Text goes in
from the top-left of the cell range, or from the focused cell without one, and is
cut off at the grid's edges. A single value fills the whole range.

Each value is converted to its column's `valueType`, and cells that are not
editable are passed over. `api.pasteText(text)` pastes text from anywhere and
returns how many cells changed.

## Filtering from the header

`floatingFilter` puts a row of filter boxes beneath the column headings:

```ts
import { FilterModule } from '@lime-soda/grid/filter';

modules: [new FilterModule<Quote>({ floatingFilter: true })];
```

It costs about a row of height, which `floatingFilterHeight` sets, so it is off
by default. `headerUi` puts the boxes beside the headings instead, which only
suits wide columns. A column sets `filterType: 'number'` to match a number
exactly rather than text, and `filterable: false` to have no box.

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

| Import                                | Adds                                                        |
| ------------------------------------- | ----------------------------------------------------------- |
| `@lime-soda/grid/tree`                | Hierarchy, expand/collapse, and the repeated group headings |
| `@lime-soda/grid/sort`                | Multi-column sort, comparators, header indicators           |
| `@lime-soda/grid/filter`              | Quick filter, per-column filters and a floating filter row  |
| `@lime-soda/grid/selection`           | Row selection, checkbox column, click and modifier handling |
| `@lime-soda/grid/selection/tree`      | Makes a parent stand for the rows beneath it, for tree data |
| `@lime-soda/grid/selection/row-range` | Shift-click spans over contiguous rows                      |
| `@lime-soda/grid/cell-flash`          | Directional flash on value change                           |
| `@lime-soda/grid/keyboard`            | Home/End, page keys, instance jumps, skipping rows          |
| `@lime-soda/grid/clipboard`           | Copy, paste, and CSV or TSV export                          |
| `@lime-soda/grid/columns`             | Resize, reorder and pin columns                             |
| `@lime-soda/grid/edit`                | Edit cells in place, and fill down                          |
| `@lime-soda/grid/range`               | Select a rectangle of cells                                 |

```ts
import { TreeModule } from '@lime-soda/grid/tree';
import { SelectionModule } from '@lime-soda/grid/selection';

grid.gridOptions = {
  columns,
  modules: [
    new TreeModule<Quote>({ getParentId: (quote) => quote.groupId, defaultExpanded: true }),
    new SelectionModule<Quote>({ mode: 'multi' }),
  ],
};
```

Each module is a separate entry point, so an app pays only for what it imports.
Measured with esbuild, minified and gzipped:

| Imports               | Wire size |
| --------------------- | --------- |
| core only             | 32.9 kB   |
| + selection/row-range | +0.4 kB   |
| + keyboard            | +0.7 kB   |
| + cell-flash          | +0.7 kB   |
| + selection/tree      | +0.9 kB   |
| + sort                | +1.3 kB   |
| + clipboard           | +1.7 kB   |
| + range               | +2.0 kB   |
| + tree                | +2.0 kB   |
| + columns             | +2.4 kB   |
| + selection           | +2.7 kB   |
| + filter              | +3.4 kB   |
| + edit                | +5.7 kB   |
| everything            | 53.1 kB   |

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
new SortModule<Quote>({ resortOnValueChange: false }); // the default

grid.api.refreshSort(); // re-order now, leaving the sort model alone
```

Set `resortOnValueChange: true` for data that changes rarely, where an order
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
state.filter; // ❌ compile error without /filter
```

| Module      | Slice                                        |
| ----------- | -------------------------------------------- |
| `sort`      | the active sort, in priority order           |
| `filter`    | the column filters and the quick filter text |
| `selection` | the selected row ids                         |
| `tree`      | the ids of the expanded rows                 |

Every slice is optional, and a slice belonging to a module that is not installed
is ignored rather than being an error — so a profile saved by a grid with more
features still restores into one with fewer, and picks the rest up again if they
return. Modules with nothing worth persisting contribute nothing: cell-flash is
an animation, and a row range is a gesture that has already finished.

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
new KeyboardModule<Quote>({
  skipRow: ({ meta }) => meta['hasChildren'] === true,
});
```

The predicate always comes from the consumer. There is deliberately no
`skipParentRows` flag: the module would have to read `meta.hasChildren` or
`meta.depth` to implement one, and those are conventions belonging to whichever
module built the hierarchy. Keeping the predicate outside is what lets the
keyboard module stay a mapping from keys onto movement.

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

Selection is three modules, because most grids do not need all three.

`SelectionModule` on its own is **flat**: it holds a set of selected row ids,
every row stands for itself, and nothing in it reads hierarchy. That is the
whole model, and it is what a grid of instruments with no grouping should pay
for.

```ts
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { RowRangeModule } from '@lime-soda/grid/selection/row-range';

modules: [
  new SelectionModule<Quote>({ mode: 'multi' }),
  new TreeSelectionModule<Quote>(), // ticking a group ticks its rows
  new RowRangeModule<Quote>(), // shift-click selects a span
];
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

**`RowRangeModule`** adds shift-click spans, taken from the projection so they
follow the rows as displayed. Without it, shift is simply an unmodified click.

A span covers rows, so crossing into a group selects the rows it crossed and no
more. A group is only taken whole when the span covers all of it — which is the
same set as clicking its heading — or when it is collapsed, since then the
heading is the only representation its contents have.

Both attach through published seams — a `SelectionMembership` and a
`RangeHandler` — rather than by reaching into core selection, so removing a
module restores the behaviour underneath rather than leaving the grid in a half
state.

Neither module installs anything. Each **declares** what it can do —
`provideSelectionMembership()`, `provideSelectionRange()` — and selection finds
the module that provides it:

```ts
class TreeSelectionModule {
  provideSelectionMembership(): SelectionMembership {
    /* a parent stands for the rows beneath it */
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

Core answers both questions itself when nothing provides them: every row stands
for itself, and shift is an unmodified click.

```ts
new SelectionModule<Quote>({
  mode: 'multi', // or 'single'
  checkboxColumn: true, // default, in either mode
  checkboxColumnWidth: 28,
  clickToSelect: false, // select by clicking anywhere in the row
  selectionWithoutKeys: false, // plain click adds instead of replacing, for touch
  isSelectable: (rowId, meta) => true,
});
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
new TreeSelectionModule<Quote>({
  scope: 'filteredChildren', // the default
  getParentId: (quote) => quote.groupId,
});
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
  type?: string | string[]; // named presets from `columnTypes`
  valueGetter?: (params) => TValue; // computed columns
  valueFormatter?: (params) => string;
  cellRenderer?: string | ((params) => TemplateResult | string);
  cellRendererParams?: Record<string, unknown>;
}
```

Values resolve `valueGetter ?? field` → `valueFormatter` → `cellRenderer`. Sorting,
filtering and cell-flash all work on the _resolved_ value, so a computed column
sorts and flashes on what it displays rather than on some field behind it.

`defaultColDef` and `columnTypes` apply beneath each definition, weakest first:
`defaultColDef` → each `type` in order → the column itself.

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

Two ways in, both landing on the same custom properties.

A typed theme object, validated on assignment:

```ts
import type { GridTheme } from '@lime-soda/grid';

const theme: GridTheme = {
  rowHeight: '28px',
  background: '#1a1a1a',
  text: '#e5e5e5',
  border: '#333',
  selectionBackground: 'rgb(59 130 246 / 18%)',
  flashUp: 'rgb(34 197 94 / 35%)',
  flashDown: 'rgb(239 68 68 / 35%)',
};

grid.gridOptions = { columns, theme };
```

Only declared tokens are accepted — an unknown key throws rather than being
silently dropped, so a typo in a saved workspace surfaces immediately. A partial
theme is fine; anything unset falls back to the stylesheet.

Or set the properties directly, on the grid itself. They inherit from there
through every shadow root, but the grid declares its own defaults, so a value on
an ancestor does not reach it:

```css
ls-grid {
  --grid-row-height: 28px;
  --grid-background: #1a1a1a;
  --grid-text: #e5e5e5;
  --grid-selection-background: rgb(59 130 246 / 18%);
}
```

The defaults come from the design system rather than from this package. Every
`--grid-*` property is a design token declared in
`support/tokens/components/grid.json` in terms of the semantic tier, so
`--grid-border` is `var(--theme-color-border-default)` and inherits the palette,
the spacing scale and the light/dark pair the rest of the system uses. The host
adopts those declarations itself, so there is no stylesheet to import here.

Light and dark follow `color-scheme`, because the semantic tier resolves through
CSS `light-dark()`. Set it the way the design system does — `color-scheme: light`
or `dark` on an ancestor — and the grid follows without a switch of its own.

The one thing an application must load is the global token stylesheet, which
defines the semantic tier every component builds on:

```ts
import '@lime-soda/tokens/variables.css';
```

The defaults are sized for a trading desk rather than for reading: 24px rows,
12px cells and an 11px header, so a given monitor holds roughly a third more
instruments than the 32px default it replaced.

Figures are set with `numericVariant`, which resolves to
`tabular-nums slashed-zero`. Tabular widths mean every digit occupies the same
advance, so a column of prices aligns on the decimal without being set in a
monospace face and without a number visibly reflowing as it ticks. The slashed
zero is for instrument codes, where `0` and `O` sit next to each other.

Every token maps to one property by the same rule — `selectionBackground` is
`--grid-selection-background`:

| Group      | Tokens                                                                                                                                                            |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typography | `font` `fontSize` `headerFontSize` `headerFontWeight`                                                                                                             |
| Metrics    | `rowHeight` `headerHeight` `cellPaddingX` `gapSmall` `gapMedium` `gapLarge` `instanceGap` `radius` `treeIndent`                                                   |
| Surfaces   | `surface` `background` `headerBackground` `placeholderBackground`                                                                                                 |
| Text       | `text` `textMuted` `headerText`                                                                                                                                   |
| Lines      | `border` `borderSubtle`                                                                                                                                           |
| State      | `focus` `focusWidth` `accent` `selectionBackground` `hoverBackground`                                                                                             |
| Flash      | `flashUp` `flashDown` `flashNeutral` `flashDuration`                                                                                                              |
| Figures    | `numericVariant`                                                                                                                                                  |
| Controls   | `instanceBorderWidth` `disabledOpacity` `treeExpanderSize` `treeExpanderFontSize` `sortIndicatorFontSize` `sortOrderFontSize` `filterInputWidth` `filterFontSize` |

`rowHeight` is the one token the grid overrides: the layout engine has already
used it to decide how many rows fit an instance, so CSS must lay them out at
exactly that height. Set it through `gridOptions.rowHeight`.

No component uses inline styles — a test walks the source and fails on any, so
every rule is reachable from a stylesheet. Module-contributed markup is styled
the same way: a module ships a `styles` stylesheet that is adopted into the
shadow roots its markup renders in, which is why the tree expander answers to
`--grid-text-muted` like everything else.

For structure rather than colour, the elements expose `::part()`: `scroller`,
`instance`, `instance-grid`, `placeholder`, `header-cell`, `header-label`,
`header-slots`, `cell`, `cell-content`, `tree-expander`, `sort-indicator`,
`filter-input`, `selection-checkbox`.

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

| Event                        | From        | Sent when                                |
| ---------------------------- | ----------- | ---------------------------------------- |
| `ls-grid-ready`              | core        | The api can be used                      |
| `ls-grid-data-changed`       | core        | A transaction was applied                |
| `ls-grid-layout-changed`     | core        | The instances were laid out again        |
| `ls-grid-sort-changed`       | `sort`      | The sort changed                         |
| `ls-grid-filter-changed`     | `filter`    | A filter changed                         |
| `ls-grid-expansion-changed`  | `tree`      | A row was expanded or collapsed          |
| `ls-grid-selection-changed`  | `selection` | The selected rows changed                |
| `ls-grid-column-resized`     | `columns`   | A column was resized                     |
| `ls-grid-column-moved`       | `columns`   | A column was moved                       |
| `ls-grid-cell-edit-started`  | `edit`      | An editor opened                         |
| `ls-grid-cell-edit-stopped`  | `edit`      | An editor closed, committed or not       |
| `ls-grid-cell-value-changed` | `edit`      | A value was written: edit, paste or fill |
| `ls-grid-cell-range-changed` | `range`     | The cell range changed, or was cleared   |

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

Available hooks: `projectionStage`, `provideColumns`, `headerSlot`,
`headerDecorator`, `cellDecorator`, `rowDecorator`, `onKeyDown`, `apiExtension`,
`getState`/`setState`.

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
