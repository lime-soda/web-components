import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/input/define';
import { getByRole, typeInto } from '../shadow-queries.js';
import { testStoryParameters } from '../story-parameters.js';

/**
 * What the input promises an application, driven as a person drives it.
 *
 * What the browser makes of each key, a click on its label, and how it behaves in a
 * form are tested in the package, with real ones.
 */
const meta: Meta = {
  title: 'Input/Tests/Interaction',
  parameters: testStoryParameters,
  render: () => html`
    <label for="instrument">Instrument</label>
    <ls-input id="instrument"></ls-input>
  `,
};

export default meta;
type Story = StoryObj;

const field = (canvas: HTMLElement) => getByRole(canvas, 'textbox') as HTMLInputElement;

export const TypingSaysWhatItHolds: Story = {
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('ls-input')!;
    const changed = fn<(event: CustomEvent<string>) => void>();
    input.addEventListener('ls-input', changed);

    await typeInto(field(canvasElement), 'UKT');

    await expect(input.value).toBe('UKT');
    await expect(changed.mock.calls.map(([event]) => event.detail)).toEqual(['U', 'UK', 'UKT']);
  },
};
