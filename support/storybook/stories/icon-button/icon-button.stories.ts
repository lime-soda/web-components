import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/icon-button/define';
import { ariaLabelControl, choiceControl, disabledControl } from '../story-controls.js';
import readme from '../../../../packages/icon-button/README.md?raw';
import { demoStoryParametersFor } from '../story-parameters.js';

interface Args {
  icon: string;
  'aria-label': string;
  size: 'sm' | 'md' | 'lg';
  variant: 'primary' | 'secondary' | 'outline' | 'ghost';
  disabled: boolean;
  onClick: () => void;
}

const meta: Meta<Args> = {
  component: 'ls-icon-button',
  title: 'Icon Button/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParametersFor(readme),
  render: ({ icon, 'aria-label': ariaLabel, size, variant, disabled, onClick }) =>
    html`<ls-icon-button
      icon=${icon}
      aria-label=${ariaLabel}
      size=${size}
      variant=${variant}
      ?disabled=${disabled}
      @click=${onClick}
    ></ls-icon-button>`,
  argTypes: {
    icon: {
      control: 'select',
      options: ['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'],
      description: 'Which icon to draw. An application adds its own with `registerIcons`.',
    },
    'aria-label': {
      ...ariaLabelControl,
      description:
        'Read out by screen readers, not shown. Always needed, because the icon says nothing to them.',
    },
    size: choiceControl(
      ['sm', 'md', 'lg'],
      'How big it is. Each size is as tall as the text button of the same name.',
    ),
    variant: choiceControl(
      ['primary', 'secondary', 'outline', 'ghost'],
      'How much it stands out. Changing it never changes the size of the button.',
    ),
    disabled: disabledControl,
  },
  args: {
    icon: 'arrow-up',
    'aria-label': 'Move up',
    size: 'md',
    variant: 'ghost',
    disabled: false,
    onClick: fn(),
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
