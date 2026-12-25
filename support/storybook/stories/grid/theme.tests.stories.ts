import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { userEvent } from 'storybook/test';
import type { Grid, GridOptions } from '@lime-soda/grid';
import '@lime-soda/grid';
import '@lime-soda/grid/layouts';
import { TreeModule } from '@lime-soda/grid/tree';
import { SortModule } from '@lime-soda/grid/sort';
import { SelectionModule } from '@lime-soda/grid/selection';
import { getAllByRole, gridReady } from './shadow-queries.js';
import {
  COLUMN_WIDTHS,
  type Instrument,
  columns,
  grouped,
  visualStoryParameters,
} from './fixtures.js';

/** One group of four, which exercises a heading, an indent and a hierarchy. */
const data = grouped(1, 4);

/** The selection module's default, and the `+ 2` below is the instance border. */
const CHECKBOX_COLUMN = 28;

/**
 * Theme tokens reaching everything they have to reach.
 *
 * A token set on the grid has to arrive through every shadow root beneath it —
 * into a cell, into a header, and into markup a module rendered and styled from
 * its own adopted stylesheet. Any of those can stop working while the others
 * carry on, so each is its own picture.
 *
 * Two things these get wrong if written carelessly, and did.
 *
 * The colour scheme has to be pinned. The design system resolves its defaults
 * through `light-dark()`, so a story that does not say which it wants renders
 * against whatever the viewer has — and a baseline captured in one is a
 * failure in the other. Every story here declares it, and the ones that matter
 * declare both.
 *
 * A theme also has to be coherent. Setting text and background but not the
 * borders leaves the grid drawing dark-mode borders across light backgrounds:
 * it looks broken, and it makes the picture useless for spotting the day one of
 * those tokens genuinely stops arriving.
 */

/**
 * Two complete themes, so nothing is left half-styled, and the single changes
 * the stories below make to them. Written as an application would: a class on
 * the grid that sets its tokens.
 */
const themes = html`<style>
  .forest {
    --grid-background: #f7fee7;
    --grid-instance-background: #f7fee7;
    --grid-instance-placeholder-background: #f7fee7;
    --grid-instance-border: 1px solid #65a30d;
    --grid-header-background: #ecfccb;
    --grid-header-text: #365314;
    --grid-header-border: 1px solid #d9f99d;
    --grid-header-divider: 2px solid #65a30d;
    --grid-cell-text: #14532d;
    --grid-cell-border: 1px solid #d9f99d;
    --grid-row-background-selected: #fef08a;
    --grid-row-background-hover: #ecfccb;
    --grid-expander-color: #3f6212;
    --grid-sort-color: #3f6212;
    --grid-checkbox-color: #4d7c0f;
    --grid-focus-color: #1d4ed8;
  }
  .midnight {
    --grid-background: #0b1020;
    --grid-instance-background: #0b1020;
    --grid-instance-placeholder-background: #0b1020;
    --grid-instance-border: 1px solid #3b82f6;
    --grid-header-background: #131a33;
    --grid-header-text: #bfdbfe;
    --grid-header-border: 1px solid #1e3a8a;
    --grid-header-divider: 2px solid #3b82f6;
    --grid-cell-text: #dbeafe;
    --grid-cell-border: 1px solid #1e3a8a;
    --grid-row-background-selected: #1e40af;
    --grid-row-background-hover: #172554;
    --grid-expander-color: #93c5fd;
    --grid-sort-color: #93c5fd;
    --grid-checkbox-color: #60a5fa;
    --grid-focus-color: #f59e0b;
  }
  .deep-indent {
    --grid-tree-indent: 48px;
  }
  .red-selection {
    --grid-row-background-selected: #fca5a5;
  }
  .tall-rows {
    --grid-row-height: 48px;
    --grid-header-height: 56px;
  }
</style>`;

const SIZES = { rowHeight: 32, headerHeight: 40 };

const gridWith = (className: string, sizes: Partial<GridOptions<Instrument>> = SIZES) => {
  const options: GridOptions<Instrument> = {
    columns,
    getRowId: (row) => row.id,
    layout: 'stack',
    modules: [
      new TreeModule<Instrument>({ getParentId: (bond) => bond.parentId, defaultExpanded: true }),
      new SortModule<Instrument>(),
      new SelectionModule<Instrument>({ mode: 'multi', checkboxColumn: true }),
    ],
    ...sizes,
  };
  // Sized to the content: a snapshot that is mostly empty canvas hides the
  // change it exists to show — and one narrower than its columns hides the
  // right-hand border it is meant to be judging. The frame was left at 420px
  // when the shared fixture widened, so every picture here was cut off mid
  // column with no right edge to check.
  const width = CHECKBOX_COLUMN + COLUMN_WIDTHS.name + COLUMN_WIDTHS.price + COLUMN_WIDTHS.size + 2;
  return html`
    ${themes}
    <div style=${`width:${width}px;height:236px`}>
      <ls-grid
        class=${className}
        .gridOptions=${options}
        .rowData=${data}
        style="height:100%"
      ></ls-grid>
    </div>
  `;
};

const meta: Meta = {
  title: 'Grid/Tests/Theming',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

// --- the defaults, in both schemes -----------------------------------------

/** Untouched, light. The baseline every themed story is a departure from. */
export const DefaultLight: Story = {
  globals: { theme: 'light' },
  render: () => gridWith(''),
};

/**
 * Untouched, dark.
 *
 * Not a duplicate: the defaults resolve through `light-dark()`, so this is a
 * different set of colours reaching the same places, and it is where an
 * unthemed border or a hard-coded literal shows up.
 */
export const DefaultDark: Story = {
  globals: { theme: 'dark' },
  render: () => gridWith(''),
};

// --- a theme reaching every layer ------------------------------------------

/**
 * One coherent theme, arriving everywhere.
 *
 * Text reaches a cell four boundaries down, the header answers its own token,
 * the tree expander is styled from the module's adopted stylesheet and still
 * takes the grid's colour, and the borders belong to the same palette as the
 * surfaces they divide.
 */
export const ThemedLight: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('forest'),
};

/**
 * The same reach, over a dark scheme.
 *
 * A theme is meant to override the defaults rather than blend with them, so
 * this should look like the light one recoloured — not like a light grid with
 * dark leftovers around its edges.
 */
export const ThemedDark: Story = {
  globals: { theme: 'dark' },
  render: () => gridWith('midnight'),
};

// --- individual tokens ------------------------------------------------------

/** Indent is a token, so a deep tree can be tightened without touching the grid. */
export const TreeIndentIsThemed: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('forest deep-indent'),
};

/** The highlight a trader sees on the rows they picked. */
export const SelectionHighlightIsThemed: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('forest red-selection'),
  play: async ({ canvasElement }) => {
    // Selected the way a user selects: ticking an instrument's checkbox.
    await gridReady(canvasElement);
    await userEvent.click(getAllByRole(canvasElement, 'checkbox', { name: 'Select' })[1]!);
  },
};

/**
 * A partial theme is valid: what is left unset keeps the component default.
 *
 * Beside `ThemedLight` this is what shows the defaults survive rather than
 * every token needing a value — and it is deliberately a token that cannot
 * clash, since a half-set palette is the fault this file used to have.
 */
export const PartialThemeKeepsTheDefaults: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('deep-indent'),
};

/** Rows and headings take their height from the tokens, unless the options set one. */
export const RowHeightIsThemed: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('forest tall-rows', {}),
};

/** Swapping the theme repaints what is already on screen. */
export const ThemeCanBeReplacedLive: Story = {
  globals: { theme: 'light' },
  render: () => gridWith('forest'),
  play: async ({ canvasElement }) => {
    await gridReady(canvasElement);
    const grid = canvasElement.querySelector('ls-grid') as Grid<Instrument>;
    grid.className = 'midnight';
    await grid.updateComplete;
  },
};
