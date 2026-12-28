import type { DisplayRow } from './types.js';

/**
 * Whether a row is a second drawing of one that already has a place.
 *
 * The flow layout draws a heading again at the top of an instance its rows
 * continue in.
 */
export function isRepeat(row: DisplayRow | undefined): boolean {
  return row?.meta?.['isRepeat'] === true;
}
