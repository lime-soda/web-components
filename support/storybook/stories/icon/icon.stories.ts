import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/icon';
import { labelControl } from '../story-controls.js';
import { demoStoryParameters } from '../story-parameters.js';

interface Args {
  name: string;
  label: string;
}

/** The one story with controls. */
const meta: Meta<Args> = {
  component: 'ls-icon',
  title: 'Icon/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParameters,
  render: ({ name, label }) => html`<ls-icon name=${name} label=${label}></ls-icon>`,
  argTypes: {
    name: {
      control: 'select',
      options: ['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'],
      description: 'Which icon to draw. An application adds its own with `registerIcons`.',
    },
    label: {
      ...labelControl,
      description:
        'Read out by screen readers, not shown. Leave it empty when text beside the icon says the same.',
    },
  },
  args: { name: 'check', label: '' },
};

export default meta;

export const Demo: StoryObj<Args> = {};
