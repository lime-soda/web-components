import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/checkbox/define';
import { focusByKeyboard } from '../shadow-queries.js';
import { visualStoryParameters } from '../story-parameters.js';

/** The pictures Chromatic compares. */
const meta: Meta = {
  title: 'Checkbox/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const states = () => html`
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(3, max-content);">
    <ls-checkbox aria-label="Empty"></ls-checkbox>
    <ls-checkbox aria-label="Ticked" checked></ls-checkbox>
    <ls-checkbox aria-label="Partly ticked" indeterminate></ls-checkbox>
    <ls-checkbox aria-label="Empty, disabled" disabled></ls-checkbox>
    <ls-checkbox aria-label="Ticked, disabled" checked disabled></ls-checkbox>
    <ls-checkbox aria-label="Partly ticked, disabled" indeterminate disabled></ls-checkbox>
  </div>
`;

export const EveryState: Story = { globals: { theme: 'light' }, render: states };

export const EveryStateDark: Story = { globals: { theme: 'dark' }, render: states };

export const TheFocusRing: Story = {
  globals: { theme: 'light' },
  render: () =>
    html`<div style="padding: 1.5rem"><ls-checkbox aria-label="Select"></ls-checkbox></div>`,
  play: ({ canvasElement }) => focusByKeyboard(canvasElement.querySelector('ls-checkbox')!),
};

/** Its tokens set on the element, which is how an application restyles it. */
export const Themed: Story = {
  globals: { theme: 'light' },
  render: () => html`
    <ls-checkbox
      aria-label="Large and round"
      checked
      style="
        --checkbox-background-checked: var(--ls-color-background-info);
        --checkbox-radius: var(--ls-radius-full);
        --checkbox-size: var(--ls-size-space-8);
      "
    ></ls-checkbox>
  `,
};
