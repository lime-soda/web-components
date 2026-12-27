import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/icon-button/define';
import { focusByKeyboard } from '../shadow-queries.js';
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

/** One row for each variant: its sizes, then disabled. */
const everyCombination = () => html`
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(4, max-content);">
    ${VARIANTS.map(
      (variant) => html`
        ${SIZES.map(
          (size) =>
            html`<ls-icon-button
              icon="arrow-up"
              aria-label="${variant} ${size}"
              size=${size}
              variant=${variant}
            ></ls-icon-button>`,
        )}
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

export const TheFocusRing: Story = {
  globals: { theme: 'light' },
  render: () => html`
    <div style="padding: 1.5rem">
      <ls-icon-button icon="arrow-up" aria-label="Move up"></ls-icon-button>
    </div>
  `,
  play: ({ canvasElement }) => focusByKeyboard(canvasElement.querySelector('ls-icon-button')!),
};

/** Its tokens set on the element, which is how an application restyles it. */
export const Themed: Story = {
  globals: { theme: 'light' },
  render: () => html`
    <ls-icon-button
      icon="arrow-up"
      aria-label="Move up"
      variant="primary"
      style="
        --icon-button-primary-background: var(--ls-color-background-info);
        --icon-button-size-md-radius: var(--ls-radius-full);
        --icon-button-size-md-padding: var(--ls-spacing-component-lg);
      "
    ></ls-icon-button>
  `,
};
