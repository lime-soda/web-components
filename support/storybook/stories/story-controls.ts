/**
 * Controls that mean the same thing on every component that has them.
 *
 * Shared, so the same property reads the same wherever it is met. A demo story
 * writes its own only for a property no other component has, and gives every
 * control a description.
 */

/** The `aria-label` attribute, for a component that shows no text of its own. */
export const ariaLabelControl = {
  control: 'text',
  description:
    'Read out by screen readers, not shown. Says what it is for, when no `<label>` does.',
} as const;

export const disabledControl = {
  control: 'boolean',
  description: 'Stops it being used, and dims it.',
} as const;

/** One of a few named values, all of them in view. */
export const choiceControl = <const T extends string>(options: readonly T[], description: string) =>
  ({ control: 'inline-radio', options, description }) as const;
