import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/input/define';
import { focusByKeyboard } from '../shadow-queries.js';
import { visualStoryParameters } from '../story-parameters.js';

/**
 * The pictures Chromatic compares.
 *
 * Including one of the input re-pointed the way a host does it, because that is
 * the component's whole purpose: everything visual comes from `--input-*`, so a
 * grid cell can drop the border and the padding without this component knowing
 * a grid exists. If that stops working, it stops working here first.
 */
const meta: Meta = {
  title: 'Input/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const states = () => html`
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(2, max-content);">
    <ls-input aria-label="Empty" placeholder="Filter"></ls-input>
    <ls-input aria-label="Holding a value" .value=${'UKT 4% 2030'}></ls-input>
    <ls-input aria-label="Active" .value=${'UKT'} active></ls-input>
    <ls-input aria-label="Disabled" .value=${'UKT'} disabled></ls-input>
    <ls-input aria-label="Search" type="search" .value=${'UKT'}></ls-input>
    <ls-input aria-label="Number" type="number" .value=${'101.25'}></ls-input>
    <ls-input aria-label="Date" type="date" .value=${'2030-01-02'}></ls-input>
    <ls-input aria-label="Date, empty" type="date"></ls-input>
  </div>
`;

export const EveryState: Story = {
  globals: { theme: 'light' },
  render: states,
};

/** The same, dark: a different set of colours arriving in the same places. */
export const EveryStateDark: Story = {
  globals: { theme: 'dark' },
  render: states,
};

export const TheFocusRing: Story = {
  globals: { theme: 'light' },
  render: () =>
    html`<div style="padding: 1.5rem"><ls-input aria-label="Instrument"></ls-input></div>`,
  play: ({ canvasElement }) => focusByKeyboard(canvasElement.querySelector('ls-input')!),
};

/** Its tokens set by whoever places it, as the grid does to make it a cell. */
export const Themed: Story = {
  globals: { theme: 'light' },
  render: () => html`
    <ls-input
      aria-label="As a cell editor"
      .value=${'INS 0'}
      style="
        --input-border-width: 0;
        --input-focus-width: 0;
        --input-padding: 0 var(--ls-spacing-component-md);
        --input-radius: 0;
      "
    ></ls-input>
  `,
};
