/** A colour for the components on the first page to be shown in. */
interface Flavour {
  id: string;
  name: string;
  light: string;
  dark: string;
  /** The drink itself, which the section fills with. */
  drink: readonly [light: string, dark: string];
}

export const flavours: readonly Flavour[] = [
  { id: 'lime', name: 'Lime', light: '#2f7a3f', dark: '#a6e34d', drink: ['#d6f3ab', '#1d3810'] },
  {
    id: 'cherry',
    name: 'Cherryade',
    light: '#c2246c',
    dark: '#ff8fc0',
    drink: ['#ffb8d7', '#451230'],
  },
  { id: 'cola', name: 'Cola', light: '#7a3b1d', dark: '#e0a37e', drink: ['#ecc8a8', '#3a1f11'] },
  { id: 'grape', name: 'Grape', light: '#6b3fa0', dark: '#c3a3f0', drink: ['#dccaf7', '#2c1b49'] },
];

/**
 * The CSS for a flavour. The page shows it and is styled with it, so what a reader copies
 * is what they saw.
 */
export const flavourCss = ({ light, dark }: Flavour, selector = '.order') => `${selector} {
  --ls-color-background-primary: light-dark(${light}, ${dark});
  --ls-color-background-primary-hover:
    color-mix(in oklab, var(--ls-color-background-primary), black 12%);
  --ls-color-background-primary-active:
    color-mix(in oklab, var(--ls-color-background-primary), black 24%);
  --ls-color-accent: var(--ls-color-background-primary);
  --ls-color-focus: var(--ls-color-background-primary);
}`;
