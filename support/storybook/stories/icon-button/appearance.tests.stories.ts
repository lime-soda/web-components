import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/button';
import '@lime-soda/icon-button';
import { visualStoryParameters } from '../story-parameters.js';

/** The pictures Chromatic compares. */
const meta: Meta = {
  title: 'Icon Button/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const SIZES = ['sm', 'md', 'lg'] as const;
const VARIANTS = ['primary', 'secondary', 'outline', 'ghost'] as const;

/** Each beside a text button of its size, which it should be as tall as. */
const everyCombination = () => html`
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(3, max-content);">
    ${VARIANTS.map((variant) =>
      SIZES.map(
        (size) => html`
          <div style="display: flex; gap: 0.5rem;">
            <ls-icon-button
              icon="arrow-up"
              aria-label="${variant} ${size}"
              size=${size}
              variant=${variant}
            ></ls-icon-button>
            <ls-button size=${size} variant=${variant}>${variant}</ls-button>
          </div>
        `,
      ),
    )}
    ${VARIANTS.map(
      (variant) => html`
        <ls-icon-button
          icon="arrow-up"
          aria-label="${variant} disabled"
          variant=${variant}
          disabled
        ></ls-icon-button>
      `,
    )}
  </div>
`;

export const EveryVariantAtEverySize: Story = {
  globals: { theme: 'light' },
  render: everyCombination,
};

/** The same, dark: a different set of colours arriving in the same places. */
export const EveryVariantAtEverySizeDark: Story = {
  globals: { theme: 'dark' },
  render: everyCombination,
};
