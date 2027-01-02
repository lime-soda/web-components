import tokens from '@lime-soda/tokens';

/** Every step of every hue, which the README has no list of. */
export function palette(): string {
  const hues = Object.entries(tokens.color as Record<string, Record<string, unknown>>).filter(
    ([, steps]) => '500' in steps,
  );
  const rows = hues.map(([hue, steps]) => {
    const cells = Object.keys(steps).map(
      (step) => `<li style="--step: var(--ls-color-${hue}-${step})"><span>${step}</span></li>`,
    );
    return `<div class="hue"><h3 id="palette-${hue}">${hue}</h3><ol aria-labelledby="palette-${hue}">${cells.join('')}</ol></div>`;
  });
  return `<section class="palette" aria-labelledby="palette"><h2 id="palette" tabindex="-1">Palette</h2>${rows.join('')}</section>`;
}
