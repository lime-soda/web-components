import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/input';
import { choiceControl, disabledControl, ariaLabelControl } from '../story-controls.js';
import { demoStoryParameters } from '../story-parameters.js';

interface Args {
  'aria-label': string;
  placeholder: string;
  value: string;
  type: 'text' | 'search' | 'number' | 'date';
  active: boolean;
  disabled: boolean;
  onInput: () => void;
}

/**
 * The one story with controls.
 *
 * The input is deliberately thin: it draws a box, holds a value and says what
 * it is. Keys belong to whoever places it — a cell editor wants Enter, Tab and
 * Escape, a filter wants its host never to see them — so there is nothing here
 * to configure about them.
 */
const meta: Meta<Args> = {
  component: 'ls-input',
  title: 'Input/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParameters,
  render: ({ 'aria-label': ariaLabel, placeholder, value, type, active, disabled, onInput }) =>
    html`<ls-input
      aria-label=${ariaLabel}
      placeholder=${placeholder}
      .value=${value}
      type=${type}
      ?active=${active}
      ?disabled=${disabled}
      @ls-input=${onInput}
    ></ls-input>`,
  argTypes: {
    'aria-label': ariaLabelControl,
    value: { control: 'text', description: 'What it holds.' },
    placeholder: { control: 'text', description: 'The hint shown while it is empty.' },
    type: choiceControl(
      ['text', 'search', 'number', 'date'],
      'What it accepts, and what screen readers call it.',
    ),
    active: {
      control: 'boolean',
      description:
        'Set when the input holds something worth noticing — a filter that is narrowing a list. Colours the outline.',
    },
    disabled: disabledControl,
  },
  args: {
    'aria-label': 'Instrument',
    placeholder: 'Filter',
    value: '',
    type: 'text',
    active: false,
    disabled: false,
    onInput: fn(),
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
