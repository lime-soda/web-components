import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { createRef, ref } from 'lit/directives/ref.js';
import type { ColumnDef, Grid, GridOptions } from '@lime-soda/grid';
import '@lime-soda/grid';
import '@lime-soda/grid/layouts';
import { TreeModule } from '@lime-soda/grid/tree';
import { SortModule } from '@lime-soda/grid/sort';
import { FilterModule } from '@lime-soda/grid/filter';
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { CellFlashModule } from '@lime-soda/grid/cell-flash';
import type { SkipRowParams } from '@lime-soda/grid';
import { EditModule } from '@lime-soda/grid/edit';
import { ClipboardModule } from '@lime-soda/grid/clipboard';
import '@lime-soda/button/define';
import type { Button } from '@lime-soda/button';
import { type Drink, generateDrinks, tick } from './drink-data.js';
import './volume-bar.js';
import './demo.css';
import { demoStoryParameters } from '../story-parameters.js';

/**
 * A kind of drink is not traded itself, so its numeric cells are empty.
 *
 * Returned as undefined rather than formatted to an empty string: a missing
 * value is already blank, and saying so here leaves the column's value type to
 * decide how the numbers that do exist should read.
 */
const traded = (field: 'last' | 'volume') => (params: { data: Drink }) =>
  params.data.parentId === null ? undefined : params.data[field];

/**
 * A kind of drink is a heading, so there is nothing on it to edit.
 *
 * The predicate form exists for exactly this: editability is a property of the
 * row as much as the column, and the module has no idea which rows are
 * headings — that is the tree's convention and therefore the story's to apply.
 */
const isDrink = ({ data }: { data: Drink }) => data.parentId !== null;

const columns: ColumnDef<Drink>[] = [
  { field: 'name', headerName: 'Drink', width: 260 },
  {
    // The type aligns it; the formatter overrides how it reads, because two
    // decimal places is a thing this column cares about and a locale default
    // cannot know.
    field: 'last',
    headerName: 'Last',
    width: 80,
    valueType: 'number',
    valueGetter: traded('last'),
    valueFormatter: ({ value }) => (value === undefined ? '' : (value as number).toFixed(2)),
    editable: isDrink,
  },
  {
    // Worked out from the row, so it follows an edit to the price.
    colId: 'change',
    headerName: 'Change',
    width: 90,
    valueType: 'number',
    valueGetter: ({ data }) =>
      data.parentId === null ? undefined : (data.last / data.open - 1) * 100,
    valueFormatter: ({ value }) =>
      value === undefined
        ? ''
        : `${(value as number) > 0 ? '+' : ''}${(value as number).toFixed(2)}%`,
  },
  {
    // Right-aligned with its separators, both from the value type.
    field: 'volume',
    headerName: 'Volume',
    width: 90,
    valueType: 'number',
    valueGetter: traded('volume'),
    editable: isDrink,
  },
  {
    colId: 'activity',
    field: 'volume',
    headerName: 'Activity',
    width: 120,
    cellRenderer: 'volume-bar',
    enableCellFlash: false,
  },
];

interface Args {
  layout: 'flow' | 'stack';
  kinds: number;
  drinks: number;
  rowHeight: number;
  expandByDefault: boolean;
  ticksPerFrame: number;
  resortOnValueChange: boolean;
  skipParentRows: boolean;
  selectionMode: 'multi' | 'single';
  checkboxColumn: boolean;
  treeSelectionScope: 'self' | 'children' | 'filteredChildren';
  clickToSelect: boolean;
  editable: boolean;
  editOnTyping: boolean;
  editOnDoubleClick: boolean;
}

/**
 * Held outside `render`, because the grid keeps the modules it started with and
 * the control for expansion has to reach the one in use. `defaultExpanded` only
 * says how a row starts, so changing it later expands nothing by itself.
 */
const drinkTree = new TreeModule<Drink>();
let lastExpandByDefault: boolean | undefined;

const getParentId = (drink: Drink) => drink.parentId;
const isTopLevel = (drink: Drink) => drink.parentId === null;
/** The predicate is the application's: the module does not know what a parent is. */
const isParentRow = ({ meta }: SkipRowParams<Drink>) => meta['hasChildren'] === true;

/**
 * The one story with controls.
 *
 * Everything else under `Grid/Tests` exists to be run and asserts against a
 * fixture it fixes; this exists to be played with. Every module is installed
 * and every option that changes what the grid does is a control, including the
 * layout — so the vertical arrangement is a switch here rather than a second
 * story that drifts from the first.
 *
 * The data is a soda exchange, trading drinks that do not exist: the grid is built
 * for trading, and a demo should look like the thing it is for. The story is named for the grid.
 */
const meta: Meta<Args> = {
  title: 'Grid/Demo',
  // The grid fills its container, and the point of the flow layout is a wide
  // one: padded, centred docs canvas would show a single instance.
  parameters: {
    ...demoStoryParameters,
    layout: 'fullscreen',
  },
  argTypes: {
    layout: {
      control: 'inline-radio',
      options: ['flow', 'stack'],
      description: 'Rows flowing into columns across the width, or one long list.',
      table: { category: 'Layout' },
    },
    kinds: {
      control: { type: 'range', min: 1, max: 50, step: 1 },
      description: 'How many kinds of drink there are.',
      table: { category: 'Data' },
    },
    drinks: {
      control: { type: 'range', min: 10, max: 10_000, step: 10 },
      description: 'How many drinks there are across all the kinds.',
      table: { category: 'Data' },
    },
    rowHeight: {
      control: { type: 'range', min: 20, max: 48, step: 1 },
      description: 'The height of a row, in pixels.',
      table: { category: 'Layout' },
    },
    ticksPerFrame: {
      control: { type: 'range', min: 1, max: 100, step: 1 },
      description: 'Rows updated per frame once ticking starts.',
      table: { category: 'Data' },
    },
    expandByDefault: {
      control: 'boolean',
      description: 'Expand every kind of drink, or collapse them all.',
      table: { category: 'Tree' },
    },
    skipParentRows: {
      control: 'boolean',
      description:
        "Arrow past the headings instead of landing on them. The predicate is the story's, not the module's — it reads meta.hasChildren, a convention the tree module owns.",
      table: { category: 'Keyboard' },
    },
    resortOnValueChange: {
      control: 'boolean',
      description:
        'Re-sort as prices tick. Sort by the last price and turn this on to see why it is off by default: rows stream past the pointer and the one you are reaching for has moved by the time you click.',
      table: { category: 'Sort' },
    },
    selectionMode: {
      control: 'inline-radio',
      options: ['multi', 'single'],
      description: 'Whether several rows can be selected, or one at a time.',
      table: { category: 'Selection' },
    },
    checkboxColumn: {
      control: 'boolean',
      description:
        'Show the leading checkbox column. Independent of the mode: single selection with checkboxes behaves like radio buttons, and the header select-all never appears in single mode.',
      table: { category: 'Selection' },
    },
    treeSelectionScope: {
      control: 'inline-radio',
      options: ['self', 'children', 'filteredChildren'],
      description:
        'What ticking a kind of drink means: itself alone, every drink beneath it, or only those the filter left visible. Type in the filter first — the last two are identical without one.',
      table: { category: 'Selection' },
    },
    editable: {
      control: 'boolean',
      description:
        'Whether the last price and the volume accept an edit. Enter, F2 or a double click opens one; Enter commits and steps down, Tab commits and steps across, Escape discards, and clicking away commits. Headings never open: they are not traded, and the column says so with a predicate rather than the module guessing.',
      table: { category: 'Editing' },
    },
    editOnTyping: {
      control: 'boolean',
      description:
        'Open an editor by typing over a focused cell, seeded with the character. Off leaves the letter keys free for an application that wants them for its own shortcuts.',
      table: { category: 'Editing' },
    },
    editOnDoubleClick: {
      control: 'boolean',
      description: 'Open an editor on double click. Off leaves editing to the keyboard.',
      table: { category: 'Editing' },
    },
    clickToSelect: {
      control: 'boolean',
      description:
        'Whether a plain click anywhere in the row selects it. Off leaves the plain click free to mean something else in the application — it does not make selection unreachable, because Ctrl-click (Cmd on macOS) selects either way. Turn the checkboxes off and leave this off to see that.',
      table: { category: 'Selection' },
    },
  },
};

export default meta;

/**
 * The layout the package exists for: drinks grouped by kind, flowing
 * left to right across the full width of the monitor. Scroll sideways — a group
 * that does not fit reappears as a heading atop the next instance.
 */
export const Demo: StoryObj<Args> = {
  args: {
    kinds: 18,
    drinks: 5000,
    rowHeight: 28,
    expandByDefault: true,
    ticksPerFrame: 50,
    resortOnValueChange: false,
    skipParentRows: false,
    selectionMode: 'multi',
    checkboxColumn: true,
    treeSelectionScope: 'filteredChildren',
    clickToSelect: false,
    editable: false,
    editOnTyping: true,
    editOnDoubleClick: true,
  },
  render: (args) => {
    const gridRef = createRef<Grid<Drink>>();
    // The instance counter polls on a frame loop. Held here so the loop can be
    // cancelled when the story is torn down: left running, it kept reading
    // `.api` off a detached grid, which throws once the options are gone.
    let counterFrame = 0;

    if (lastExpandByDefault !== undefined && lastExpandByDefault !== args.expandByDefault) {
      if (args.expandByDefault) drinkTree.expandAll();
      else drinkTree.collapseAll();
    }
    lastExpandByDefault = args.expandByDefault;

    const data = generateDrinks(args.kinds, args.drinks);
    let frame: number | null = null;

    const options: GridOptions<Drink> = {
      columns,
      layout: args.layout,
      rowHeight: args.rowHeight,
      headerHeight: args.rowHeight,
      ariaLabel: `Soda exchange: ${args.drinks} drinks of ${args.kinds} kinds`,
      modules: [
        drinkTree,
        new SortModule<Drink>(),
        new FilterModule<Drink>(),
        new ClipboardModule<Drink>(),
        new CellFlashModule<Drink>(),
        new EditModule<Drink>(),
        // Row selection is flat on its own. The tree selection module is what makes
        // ticking a kind select the drinks beneath it, respecting the
        // current filter and showing indeterminate while only some are.
        new SelectionModule<Drink>(),
        new TreeSelectionModule<Drink>(),
      ],
      tree: { getParentId, defaultExpanded: args.expandByDefault ? isTopLevel : false },
      treeSelection: { getParentId, scope: args.treeSelectionScope },
      sort: { resortOnValueChange: args.resortOnValueChange },
      keyboard: args.skipParentRows ? { skipRow: isParentRow } : {},
      selection: {
        mode: args.selectionMode,
        checkboxColumn: args.checkboxColumn,
        clickToSelect: args.clickToSelect,
      },
      // Off in the args to begin with: this story ticks fifty rows a frame, and
      // a grid writing to itself while someone types is a poor first impression.
      edit: {
        editable: args.editable,
        editOnTyping: args.editOnTyping,
        editOnDoubleClick: args.editOnDoubleClick,
      },
    };

    const toggleTicking = (event: Event) => {
      const button = event.currentTarget as Button;
      const grid = gridRef.value;
      if (!grid) return;

      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
        button.variant = 'outline';
        button.textContent = 'Start ticking';
        return;
      }

      // The one button that reports state rather than just doing something, so
      // it takes the accent while it is running.
      button.variant = 'primary';
      button.textContent = 'Stop ticking';

      const run = () => {
        grid.api.applyTransaction({ update: tick(data, args.ticksPerFrame) });
        frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    };

    return html`
      <div class="demo">
        <div class="demo__toolbar">
          <ls-button size="sm" variant="outline" @click=${toggleTicking}> Start ticking </ls-button>
          <ls-button
            size="sm"
            variant="outline"
            @click=${() => gridRef.value?.api.tree.expandAll()}
          >
            Expand all
          </ls-button>
          <ls-button
            size="sm"
            variant="outline"
            @click=${() => gridRef.value?.api.tree.collapseAll()}
          >
            Collapse all
          </ls-button>
          <input
            type="search"
            placeholder="Filter drinks…"
            aria-label="Filter drinks"
            @input=${(event: Event) => {
              const text = (event.target as HTMLInputElement).value.toLowerCase();
              gridRef.value?.api.setOption(
                'filter',
                text === '' ? null : (drink) => drink.name.toLowerCase().includes(text),
              );
            }}
          />
          <ls-button size="sm" variant="outline" @click=${() => gridRef.value?.api.sort.clear()}>
            Clear sort
          </ls-button>
          <ls-button
            size="sm"
            variant="outline"
            @click=${() => gridRef.value?.api.selection.selectAll()}
          >
            Select all
          </ls-button>
          <ls-button
            size="sm"
            variant="outline"
            @click=${() => gridRef.value?.api.selection.clear()}
          >
            Clear selection
          </ls-button>
          <span class="demo__stat">
            <strong>${args.drinks.toLocaleString()}</strong> drinks of
            <strong>${args.kinds}</strong> kinds
          </span>
          <span class="demo__stat">
            instances: <strong>${''}</strong>
            <span
              ${ref((el) => {
                cancelAnimationFrame(counterFrame);
                if (!el) return;
                const update = () => {
                  const grid = gridRef.value;
                  // `.api` throws until `gridOptions` is set, and the story can
                  // be pulled out from under the loop between frames.
                  if (grid?.isConnected && grid.gridOptions) {
                    el.textContent = String(grid.api.getLayout().instances.length);
                  }
                  counterFrame = requestAnimationFrame(update);
                };
                counterFrame = requestAnimationFrame(update);
              })}
            ></span>
          </span>
        </div>
        <div class="demo__grid">
          <ls-grid
            ${ref(gridRef)}
            .gridOptions=${options}
            .rowData=${data}
            style="height: 100%"
          ></ls-grid>
        </div>
      </div>
    `;
  },
};
