import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/button/define';
import { choiceControl, disabledControl } from '../story-controls.js';
import readme from '../../../../packages/button/README.md?raw';
import { demoStoryParametersFor } from '../story-parameters.js';

interface Args {
  content: string;
  size: 'sm' | 'md' | 'lg';
  variant: 'primary' | 'secondary' | 'outline' | 'ghost';
  type: 'button' | 'submit' | 'reset';
  disabled: boolean;
  onClick: () => void;
}

const meta: Meta<Args> = {
  component: 'ls-button',
  title: 'Button/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParametersFor(readme),
  render: ({ content, disabled, onClick, size, type, variant }) =>
    html`<ls-button
      size=${size}
      variant=${variant}
      type=${type}
      ?disabled=${disabled}
      @click=${onClick}
      >${content}</ls-button
    >`,
  argTypes: {
    content: {
      control: 'text',
      description:
        'What the button shows. Placed inside the element, so it can be markup as well as text.',
    },
    size: choiceControl(
      ['sm', 'md', 'lg'],
      'How big it is. Each size is a step below a typical UI, to leave room for data.',
    ),
    variant: choiceControl(
      ['primary', 'secondary', 'outline', 'ghost'],
      'How much it stands out. Changing it never changes the size of the button.',
    ),
    type: choiceControl(['button', 'submit', 'reset'], 'What it does to the form it is in.'),
    disabled: disabledControl,
  },
  args: {
    content: 'Button',
    disabled: false,
    onClick: fn(),
    size: 'md',
    type: 'button',
    variant: 'primary',
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
