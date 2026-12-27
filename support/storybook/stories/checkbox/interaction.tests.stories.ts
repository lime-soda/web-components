import type { Meta, StoryObj } from '@storybook/web-components-vite';
import type { CheckboxChangeDetail } from '@lime-soda/checkbox';
import { expect, fn, userEvent } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/checkbox/define';
import { getByRole } from '../shadow-queries.js';
import { testStoryParameters } from '../story-parameters.js';

/**
 * What the checkbox promises an application, driven as a person drives it.
 *
 * Its keys, a click on its label, and how it behaves in a form are tested in the
 * package, with real ones.
 */
const meta: Meta = {
  title: 'Checkbox/Tests/Interaction',
  parameters: testStoryParameters,
  render: () => html`<label><ls-checkbox></ls-checkbox> Active only</label>`,
};

export default meta;
type Story = StoryObj;

const box = (canvas: HTMLElement) => getByRole(canvas, 'checkbox') as HTMLInputElement;

export const ClickingItTicksItAndSaysSo: Story = {
  play: async ({ canvasElement }) => {
    const changed = fn<(event: CustomEvent<CheckboxChangeDetail>) => void>();
    canvasElement.querySelector('ls-checkbox')!.addEventListener('ls-change', changed);

    await userEvent.click(box(canvasElement));

    await expect(box(canvasElement).checked).toBe(true);
    await expect(changed).toHaveBeenCalledTimes(1);
    await expect(changed.mock.calls[0]![0].detail.checked).toBe(true);
  },
};

export const PartlyTickedBecomesTicked: Story = {
  render: () => html`<ls-checkbox aria-label="Every row" indeterminate></ls-checkbox>`,
  play: async ({ canvasElement }) => {
    await expect(box(canvasElement).indeterminate).toBe(true);

    await userEvent.click(box(canvasElement));

    await expect(box(canvasElement).indeterminate).toBe(false);
    await expect(box(canvasElement).checked).toBe(true);
  },
};
