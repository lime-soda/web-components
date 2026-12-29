import type { LayoutInstance } from './types.js';

/** The first and last block to draw. The last is before the first when there are none. */
export interface BlockRange {
  readonly first: number;
  readonly last: number;
}

/**
 * Which blocks to draw: those in view, and a screenful either side of them.
 *
 * Blocks are all one width, so where the reader has scrolled to says which they
 * are. The rest are ready before the reader gets to them.
 */
export function blocksNearView(
  instances: readonly LayoutInstance[],
  scrolled: number,
  width: number,
): BlockRange {
  // Nothing until the grid has a size, as how many rows fit is not known either.
  if (instances.length === 0 || width <= 0) return { first: 0, last: -1 };
  const step = stepOf(instances);
  const end = instances.length - 1;
  const last = Math.min(end, Math.floor((scrolled + 2 * width) / step));
  return { first: Math.max(0, Math.min(last, Math.floor((scrolled - width) / step))), last };
}

/**
 * The block the reader is looking at: the first that is wholly in view.
 *
 * When none is, it is the last in view at all, whose left edge is likelier to be.
 */
export function blockInView(
  instances: readonly LayoutInstance[],
  scrolled: number,
  width: number,
): number {
  if (instances.length === 0) return 0;
  const step = stepOf(instances);
  // Scroll positions can be a fraction of a pixel out.
  const whole = Math.ceil((scrolled - 1) / step);
  const fits = whole * step + instances[0]!.width <= scrolled + width + 1;
  const index = fits ? whole : Math.floor((scrolled + width - 1) / step);
  return Math.max(0, Math.min(instances.length - 1, index));
}

/** From the start of one block to the start of the next. */
const stepOf = (instances: readonly LayoutInstance[]): number =>
  Math.max(1, instances[1]?.offset ?? instances[0]!.width);
