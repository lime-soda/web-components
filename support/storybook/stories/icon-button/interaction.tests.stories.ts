import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/icon-button/define';
import { getByRole } from '../shadow-queries.js';
import { testStoryParameters } from '../story-parameters.js';

/**
 * What the icon button promises an application, driven as a person drives it.
 *
 * Its keys are tested in the package, where they are real ones.
 */
const meta: Meta = {
  title: 'Icon Button/Tests/Interaction',
  parameters: testStoryParameters,
  render: () => html`<ls-icon-button icon="arrow-up" aria-label="Move up"></ls-icon-button>`,
};

export default meta;
type Story = StoryObj;

export const ClickingItReachesThePage: Story = {
  play: async ({ canvasElement }) => {
    const clicked = fn();
    canvasElement
      .querySelector('ls-icon-button')!
      .addEventListener('click', clicked, { once: true });

    // Found by its `aria-label`, the only name it has.
    await userEvent.click(getByRole(canvasElement, 'button', { name: 'Move up' }));

    await expect(clicked).toHaveBeenCalled();
  },
};

export const ItCannotBePressedWhileDisabled: Story = {
  render: () =>
    html`<ls-icon-button icon="arrow-up" aria-label="Move up" disabled></ls-icon-button>`,
  play: async ({ canvasElement }) => {
    const clicked = fn();
    canvasElement.querySelector('ls-icon-button')!.addEventListener('click', clicked);

    await userEvent.click(getByRole(canvasElement, 'button', { name: 'Move up' }), {
      pointerEventsCheck: 0,
    });

    await expect(clicked).not.toHaveBeenCalled();
  },
};
