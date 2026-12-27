import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { fn } from 'storybook/test';
import { html } from 'lit';
import '@lime-soda/button';
import { choiceControl, disabledControl } from '../story-controls.js';
import { demoStoryParameters } from '../story-parameters.js';

interface Args {
  content: string;
  size: 'sm' | 'md' | 'lg';
  variant: 'primary' | 'secondary' | 'outline' | 'ghost';
  disabled: boolean;
  onClick: () => void;
}

/**
 * The one story with controls.
 *
 * Every property the button has is a control, so the way to see a secondary
 * large button is to ask for one rather than to find the story someone wrote
 * for it. The file used to hold nine stories, four of which differed only in
 * which variant they hard-coded — a gallery that had to be extended by hand
 * every time the component gained an option, and which said nothing a control
 * could not.
 *
 * What is left of that gallery is next door, under Tests, where the pictures
 * Chromatic compares are grouped and where nobody is invited to change the
 * arguments they were captured with.
 */
const meta: Meta<Args> = {
  component: 'ls-button',
  title: 'Button/Demo',
  tags: ['autodocs'],
  parameters: demoStoryParameters,
  render: ({ content, disabled, onClick, size, variant }) =>
    html`<ls-button size=${size} variant=${variant} ?disabled=${disabled} @click=${onClick}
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
    disabled: disabledControl,
  },
  args: {
    content: 'Button',
    disabled: false,
    onClick: fn(),
    size: 'md',
    variant: 'primary',
  },
};

export default meta;

export const Demo: StoryObj<Args> = {};
