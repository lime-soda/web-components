import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/checkbox';

interface Args {
  label: string;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: () => void;
}

/** The one story with controls. */
const meta: Meta<Args> = {
  component: 'ls-checkbox',
  title: 'Checkbox/Demo',
  tags: ['autodocs'],
  parameters: { controls: { expanded: true }, a11y: { test: 'error' } },
  render: ({ label, checked, indeterminate, disabled, onChange }) =>
    html`<ls-checkbox
      label=${label}
      ?checked=${checked}
      ?indeterminate=${indeterminate}
      ?disabled=${disabled}
      @ls-change=${onChange}
    ></ls-checkbox>`,
  argTypes: {
    label: {
      control: 'text',
      description: 'Read out by screen readers, not shown. Says what the box is for.',
    },
    checked: { control: 'boolean' },
    indeterminate: {
      control: 'boolean',
      description: 'Neither ticked nor not, as when only some of what it stands for is.',
    },
    disabled: { control: 'boolean' },
  },
  args: {
    label: 'Select',
    checked: true,
    indeterminate: false,
    disabled: false,
    onChange: fn(),
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
