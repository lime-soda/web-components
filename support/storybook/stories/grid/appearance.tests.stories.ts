import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent } from 'storybook/test';
import '@lime-soda/grid/layouts';
import { EditModule } from '@lime-soda/grid/edit';
import { SelectionModule } from '@lime-soda/grid/selection';
import { TreeSelectionModule } from '@lime-soda/grid/selection/tree';
import { SortModule } from '@lime-soda/grid/sort';
import { TreeModule } from '@lime-soda/grid/tree';
import {
  type Instrument,
  columns,
  grouped,
  instruments,
  mountGrid,
  visualStoryParameters,
} from './fixtures.js';
import {
  getAllByRole,
  getByRole,
  gridReady,
  pressKey,
  settleRenders,
  tabInto,
  typeInto,
} from './shadow-queries.js';

/**
 * The pictures Chromatic compares: the grid as it comes.
 *
 * What its tokens and parts change is next door, in Theming and Parts, and both
 * of those use the stacked layout.
 */
const meta: Meta = {
  title: 'Grid/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const getParentId = (row: Instrument) => row.parentId;

/** Two blocks and part of a third, with a group's heading repeated in the second. */
const flow = () =>
  mountGrid({
    data: grouped(2, 7),
    width: 1040,
    height: 236,
    options: {
      modules: [
        new TreeModule<Instrument>(),
        new SortModule<Instrument>(),
        new SelectionModule<Instrument>(),
        new TreeSelectionModule<Instrument>(),
      ],
      tree: { getParentId, defaultExpanded: true },
      treeSelection: { getParentId },
    },
  });

/** Sorted, with one row selected and so its group partly selected. */
const sortAndSelect: NonNullable<Story['play']> = async ({ canvasElement }) => {
  await gridReady(canvasElement);
  await userEvent.click(getAllByRole(canvasElement, 'button', { name: 'Price' })[0]!);
  await userEvent.click(getAllByRole(canvasElement, 'checkbox', { name: 'Select' })[2]!);
  await settleRenders(canvasElement);
};

export const TheFlowLayout: Story = {
  globals: { theme: 'light' },
  render: flow,
  play: sortAndSelect,
};

/** The same, dark: a different set of colours arriving in the same places. */
export const TheFlowLayoutDark: Story = {
  globals: { theme: 'dark' },
  render: flow,
  play: sortAndSelect,
};

const editable = () =>
  mountGrid({
    data: instruments(4),
    width: 500,
    height: 170,
    options: {
      layout: 'stack',
      columns,
      modules: [new EditModule<Instrument>()],
      edit: { editable: true },
    },
  });

export const TheFocusRing: Story = {
  globals: { theme: 'light' },
  render: editable,
  play: async ({ canvasElement }) => {
    await gridReady(canvasElement);
    tabInto(canvasElement);
    await pressKey('ArrowRight');
  },
};

/** The editor is the cell while it is open: no box of its own inside the ring. */
export const AnOpenEditor: Story = {
  globals: { theme: 'light' },
  render: editable,
  play: async ({ canvasElement }) => {
    await gridReady(canvasElement);
    tabInto(canvasElement);
    await pressKey('Enter');
    await settleRenders(canvasElement);
    await expect(getByRole(canvasElement, 'textbox')).toBeTruthy();
  },
};

/** Still open and outlined after Enter, for the value to be put right. */
export const ARefusedEdit: Story = {
  globals: { theme: 'light' },
  render: () =>
    mountGrid({
      data: instruments(4),
      width: 500,
      height: 170,
      options: {
        layout: 'stack',
        columns: columns.map((column) => ({ ...column, valueSetter: () => undefined })),
        modules: [new EditModule<Instrument>()],
        edit: { editable: true },
      },
    }),
  play: async ({ canvasElement }) => {
    await gridReady(canvasElement);
    tabInto(canvasElement);
    await pressKey('Enter');
    await settleRenders(canvasElement);
    await typeInto(getByRole(canvasElement, 'textbox') as HTMLInputElement, 'No');
    await pressKey('Enter');
    await settleRenders(canvasElement);
    await expect(getByRole(canvasElement, 'textbox').getAttribute('aria-invalid')).toBe('true');
  },
};

const empty = (layout: 'flow' | 'stack') => () =>
  mountGrid({ data: [], width: 700, height: 170, options: { layout, columns } });

/** The headings stay, and the message is in the middle of the grid rather than of a block. */
export const RowsLeftOutByMaxInstances: Story = {
  globals: { theme: 'light' },
  render: () =>
    mountGrid({
      data: instruments(40),
      options: { maxInstances: 1 },
      width: 700,
      height: 236,
    }),
};

export const NoRowsInTheFlowLayout: Story = {
  globals: { theme: 'light' },
  render: empty('flow'),
};

export const NoRowsInTheStackLayout: Story = {
  globals: { theme: 'dark' },
  render: empty('stack'),
};
