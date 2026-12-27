import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/icon/define';
import { visualStoryParameters } from '../story-parameters.js';

/** The pictures Chromatic compares. */
const meta: Meta = {
  title: 'Icon/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const NAMES = ['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'];
const SIZES = ['12px', '16px', '32px'];

/** Every icon, at the size the grid uses, its own, and one where its shape shows. */
const everyIcon = () =>
  html`<div style="display: grid; gap: 1rem; grid-template-columns: repeat(5, max-content);">
    ${SIZES.map((size) =>
      NAMES.map((name) => html`<ls-icon name=${name} style="--icon-size: ${size}"></ls-icon>`),
    )}
  </div>`;

export const EveryIcon: Story = { globals: { theme: 'light' }, render: everyIcon };

export const EveryIconDark: Story = { globals: { theme: 'dark' }, render: everyIcon };
