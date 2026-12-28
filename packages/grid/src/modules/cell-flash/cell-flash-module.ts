import * as tokens from '@lime-soda/tokens/grid';
import type { CSSResult } from 'lit';
import { propertyOf } from '../../theme/read-token.js';
import { getCellValue } from '../../columns/resolve-columns.js';
import type { CellContext, CellDecoration, GridModule, ModuleContext } from '../types.js';

export type FlashDirection = 'up' | 'down' | 'neutral';

export interface CellFlashModuleOptions {
  /**
   * Colour a rise green and a fall red, rather than flashing one colour.
   * On by default: direction is the point of a flash on a trading desk.
   */
  directional?: boolean;
  /** Decide the direction yourself, for values that are not numbers. */
  getDirection?: (next: unknown, previous: unknown) => FlashDirection | null;
}

const DEFAULT_DURATION = 600;

/**
 * Flashes a cell when its value changes.
 *
 * Fires on the *resolved* value, so a computed column flashes when what it shows
 * changes rather than when some field behind it does, and a formatter that rounds
 * away a movement correctly produces no flash.
 *
 * The animation is imperative — Web Animations rather than CSS — because a CSS
 * animation will not retrigger reliably when the same class is reapplied within a
 * frame, which on a fast feed is most of them.
 */
export class CellFlashModule<TData = unknown> implements GridModule<TData> {
  readonly id = 'cell-flash';
  readonly optionKey = 'cellFlash';

  private options: CellFlashModuleOptions = {};
  private context?: ModuleContext<TData>;
  /**
   * What each cell on the page last showed.
   *
   * By element rather than by row and column. A cell that scrolls away is
   * forgotten with its element, so it does not flash on its return for a change
   * nobody was looking at. A row drawn twice has a cell in each, and both flash.
   */
  private shown = new WeakMap<HTMLElement, unknown>();
  private readonly running = new Map<HTMLElement, Animation>();

  configure(options: CellFlashModuleOptions | undefined): void {
    this.options = options ?? {};
    this.context?.invalidate();
  }

  apiExtension(): Record<string, unknown> {
    return {
      getCellFlash: () => this.options,
      setCellFlash: (options: CellFlashModuleOptions) => this.configure(options),
    };
  }

  init(context: ModuleContext<TData>): void {
    this.context = context;
  }

  destroy(): void {
    for (const animation of this.running.values()) animation.cancel();
    this.running.clear();
    this.shown = new WeakMap();
  }

  cellDecorator(ctx: CellContext<TData>): CellDecoration | null {
    if (ctx.column.enableCellFlash === false) return null;
    if (!ctx.node) return null;

    const value = getCellValue(ctx.column, ctx.node);
    return { onRendered: (cell) => this.show(cell, value) };
  }

  private show(cell: HTMLElement, value: unknown): void {
    // Whether the cell has shown anything is what decides the flash, and an
    // undefined previous value is a real value, not an absent one.
    const isNew = !this.shown.has(cell);
    const previous = this.shown.get(cell);
    this.shown.set(cell, value);
    if (isNew || Object.is(previous, value)) return;

    const direction = this.directionOf(value, previous);
    if (direction !== null) this.flash(cell, direction);
  }

  private directionOf(next: unknown, previous: unknown): FlashDirection | null {
    if (this.options.getDirection) return this.options.getDirection(next, previous);
    if ((this.options.directional ?? true) === false) return 'neutral';

    if (typeof next === 'number' && typeof previous === 'number') {
      return next > previous ? 'up' : 'down';
    }
    return 'neutral';
  }

  private flash(cell: HTMLElement, direction: FlashDirection): void {
    this.running.get(cell)?.cancel();

    const colour = this.colourFor(cell, direction);
    // No token, no flash. The colours come from the design system, and a
    // component inventing one because a stylesheet was not loaded is how a
    // palette ends up with greens nobody chose.
    if (colour === undefined) return;

    const duration = readNumber(cell, tokens.flash.duration) ?? DEFAULT_DURATION;
    const easing = readToken(cell, tokens.flash.easing) || 'linear';

    // Only where it starts, so that it ends at whatever the cell's background is.
    // Ending at transparent hid a selected row's until the flash was over.
    const animation = cell.animate([{ backgroundColor: colour, offset: 0 }], { duration, easing });

    animation.onfinish = () => this.running.delete(cell);
    animation.oncancel = () => this.running.delete(cell);
    this.running.set(cell, animation);
  }

  /**
   * The flash colour for a direction, from the design tokens and nowhere else.
   *
   * Undefined when the token is missing, which means the application has not
   * loaded `@lime-soda/tokens/variables.css` — a setup error the design system
   * already documents. This used to fall back to a hard-coded green, red and
   * grey: three colours from no palette in particular, shipped in a package
   * whose whole claim is that a component's appearance comes from its tokens.
   */
  private colourFor(cell: HTMLElement, direction: FlashDirection): string | undefined {
    const token =
      direction === 'up'
        ? tokens.flash.up
        : direction === 'down'
          ? tokens.flash.down
          : tokens.flash.neutral;

    const value = readToken(cell, token);
    return value === '' ? undefined : value;
  }
}

/** What a token comes to on an element. */
function readToken(element: HTMLElement, token: CSSResult): string {
  return getComputedStyle(element).getPropertyValue(propertyOf(token)).trim();
}

/** Reads a token holding a CSS time as milliseconds. */
function readNumber(element: HTMLElement, token: CSSResult): number | undefined {
  const raw = readToken(element, token);
  if (raw === '') return undefined;

  const parsed = Number.parseFloat(raw);
  if (Number.isNaN(parsed)) return undefined;

  const isSeconds = raw.endsWith('s') && !raw.endsWith('ms');
  return isSeconds ? parsed * 1000 : parsed;
}
