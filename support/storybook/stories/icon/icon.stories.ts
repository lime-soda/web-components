import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/icon';

interface Args {
  name: string;
  label: string;
}

/** The one story with controls. */
const meta: Meta<Args> = {
  component: 'ls-icon',
  title: 'Icon/Demo',
  tags: ['autodocs'],
  parameters: { controls: { expanded: true }, a11y: { test: 'error' } },
  render: ({ name, label }) => html`<ls-icon name=${name} label=${label}></ls-icon>`,
  argTypes: {
    name: {
      control: 'select',
      options: ['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'],
      description: 'Which icon to draw. An application adds its own with `registerIcons`.',
    },
    label: {
      control: 'text',
      description: 'What the icon means, when nothing beside it says so. Hidden without one.',
    },
  },
  args: { name: 'check', label: '' },
};

export default meta;

export const Demo: StoryObj<Args> = {};
