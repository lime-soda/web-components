import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/checkbox/define';
import { disabledControl, ariaLabelControl } from '../story-controls.js';
import readme from '../../../../packages/checkbox/README.md?raw';
import { demoStoryParametersFor } from '../story-parameters.js';

interface Args {
  'aria-label': string;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onChange: () => void;
}

const meta: Meta<Args> = {
  component: 'ls-checkbox',
  title: 'Checkbox/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParametersFor(readme),
  render: ({ 'aria-label': ariaLabel, checked, indeterminate, disabled, onChange }) =>
    html`<ls-checkbox
      aria-label=${ariaLabel}
      ?checked=${checked}
      ?indeterminate=${indeterminate}
      ?disabled=${disabled}
      @ls-change=${onChange}
    ></ls-checkbox>`,
  argTypes: {
    'aria-label': ariaLabelControl,
    checked: { control: 'boolean', description: 'Whether it is ticked.' },
    indeterminate: {
      control: 'boolean',
      description: 'Neither ticked nor not, as when only some of what it stands for is.',
    },
    disabled: disabledControl,
  },
  args: {
    'aria-label': 'Select',
    checked: true,
    indeterminate: false,
    disabled: false,
    onChange: fn(),
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
