import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/icon';
import { demoStoryParameters } from '../story-parameters.js';

interface Args {
  name: string;
}

/** The one story with controls. */
const meta: Meta<Args> = {
  component: 'ls-icon',
  title: 'Icon/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParameters,
  render: ({ name }) => html`<ls-icon name=${name}></ls-icon>`,
  argTypes: {
    name: {
      control: 'select',
      options: ['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'],
      description: 'Which icon to draw. An application adds its own with `registerIcons`.',
    },
  },
  args: { name: 'check' },
};

export default meta;

export const Demo: StoryObj<Args> = {};
