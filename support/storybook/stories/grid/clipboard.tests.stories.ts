import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent } from 'storybook/test';
import '@lime-soda/grid';
import '@lime-soda/grid/layouts';
import { ClipboardModule } from '@lime-soda/grid/clipboard';
import { EditModule } from '@lime-soda/grid/edit';
import { cellsOf, dataRows, tabInto, gridReady, pressKey } from './shadow-queries.js';
import { type Instrument, instruments, mountGrid, testStoryParameters } from './fixtures.js';

/**
 * Which key presses the grid takes, and which it leaves alone.
 *
 * Copying is the module's whole reason to exist, and the part that can go wrong
 * without anyone noticing is the second half: a filter input is a place where
 * Ctrl-C means the text the user selected, not the grid beneath it. Taking the
 * key there would quietly replace what they were copying.
 *
 * What is asserted is whether the grid claimed the press. Reading the system
 * clipboard back needs a permission the test browser will not grant, and the
 * text the module produces is fixed by its own unit tests — this is the half
 * those cannot see.
 */

const data = instruments(5);

const withClipboard = (options: ConstructorParameters<typeof ClipboardModule>[0] = {}) =>
  mountGrid({
    data,
    options: { layout: 'stack', modules: [new ClipboardModule<Instrument>(options)] },
    width: 500,
    height: 236,
  });

const meta: Meta = {
  title: 'Grid/Tests/Clipboard',
  parameters: testStoryParameters,
  render: () => withClipboard(),
};

export default meta;
type Story = StoryObj;

const firstCell = (canvas: HTMLElement) => cellsOf(dataRows(canvas)[0]!)[0]!;

export const CtrlCIsClaimed: Story = {
  play: async ({ canvasElement }) => {
    await gridReady(canvasElement);
    await userEvent.click(firstCell(canvasElement));

    await expect(await pressKey('c', { ctrlKey: true })).toBe(true);
  },
};

export const CmdCIsClaimed: Story = {
  play: async ({ canvasElement }) => {
    // macOS, where Cmd is the copy modifier.
    await gridReady(canvasElement);
    await userEvent.click(firstCell(canvasElement));

    await expect(await pressKey('c', { metaKey: true })).toBe(true);
  },
};

export const PlainCIsNot: Story = {
  play: async ({ canvasElement }) => {
    // A letter on its own belongs to whatever might type it later.
    await gridReady(canvasElement);
    await userEvent.click(firstCell(canvasElement));

    await expect(await pressKey('c')).toBe(false);
  },
};

export const CopyingInsideACellEditorIsLeftAlone: Story = {
  render: () =>
    mountGrid({
      data,
      options: {
        layout: 'stack',
        modules: [
          new ClipboardModule<Instrument>(),
          new EditModule<Instrument>({ editable: true }),
        ],
      },
      width: 500,
      height: 236,
    }),
  play: async ({ canvasElement }) => {
    // In an editor the user means the text they selected. Taking the key here
    // would replace it with the grid, silently.
    await gridReady(canvasElement);
    tabInto(canvasElement);
    await pressKey('F2');
    await gridReady(canvasElement);

    await expect(await pressKey('c', { ctrlKey: true })).toBe(false);
  },
};

export const TheKeyCanBeLeftUnbound: Story = {
  render: () => withClipboard({ copyOnKeyboard: false }),
  play: async ({ canvasElement }) => {
    // For an application that would rather drive copying from its own toolbar
    // than have the grid claim a key it wants.
    await gridReady(canvasElement);
    await userEvent.click(firstCell(canvasElement));

    await expect(await pressKey('c', { ctrlKey: true })).toBe(false);
  },
};
