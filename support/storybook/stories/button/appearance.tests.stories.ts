import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '@lime-soda/button';
import { focusByKeyboard } from '../shadow-queries.js';
import { visualStoryParameters } from '../story-parameters.js';

/**
 * The pictures Chromatic compares.
 *
 * These assert nothing, and deliberately: what is worth checking about a
 * variant is how it looks, and an assertion about a colour is a copy of the
 * stylesheet that fails whenever the design changes on purpose. The package's
 * browser tests hold the things that are structural rather than visual — that
 * every variant has the same box, that the focus ring uses the design system's
 * focus colour and not the accent.
 *
 * One story per grid of options rather than one per option: four variants times
 * three sizes is twelve captures if each gets its own story, and a reviewer
 * comparing twelve near-identical images finds nothing. Together they are one
 * image where a change to any of them is obvious.
 */

const meta: Meta = {
  title: 'Button/Tests/Appearance',
  parameters: visualStoryParameters,
};

export default meta;
type Story = StoryObj;

const SIZES = ['sm', 'md', 'lg'] as const;
const VARIANTS = ['primary', 'secondary', 'outline', 'ghost'] as const;

/** One row for each variant: its sizes, then disabled. One image, so a change to any of them is obvious. */
const everyCombination = () => html`
  <div style="display: grid; gap: 1rem; grid-template-columns: repeat(4, max-content);">
    ${VARIANTS.map(
      (variant) => html`
        ${SIZES.map(
          (size) => html`<ls-button size=${size} variant=${variant}>${variant} ${size}</ls-button>`,
        )}
        <ls-button variant=${variant} disabled>${variant} disabled</ls-button>
      `,
    )}
  </div>
`;

export const EveryVariantAtEverySize: Story = {
  globals: { theme: 'light' },
  render: everyCombination,
};

/**
 * The same, dark.
 *
 * Not a duplicate: the semantic tier resolves through `light-dark()`, so this is
 * a different set of colours arriving in the same places, and it is where a
 * hard-coded literal in a component shows up.
 */
export const EveryVariantAtEverySizeDark: Story = {
  globals: { theme: 'dark' },
  render: everyCombination,
};

export const TheFocusRing: Story = {
  globals: { theme: 'light' },
  // The ring sits outside the button by its offset, so the story gives it room
  // rather than letting it run into the crop edge.
  render: () => html`<div style="padding: 1.5rem"><ls-button>Buy</ls-button></div>`,
  play: ({ canvasElement }) => focusByKeyboard(canvasElement.querySelector('ls-button')!),
};

/** Its tokens set on the element, which is how an application restyles it. */
export const Themed: Story = {
  globals: { theme: 'light' },
  render: () => html`
    <ls-button
      style="
        --button-primary-background: var(--ls-color-background-info);
        --button-size-md-border-radius: var(--ls-radius-full);
        --button-size-md-padding: var(--ls-spacing-component-md) var(--ls-spacing-layout-xl);
      "
      >Buy</ls-button
    >
  `,
};
