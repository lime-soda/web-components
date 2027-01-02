import { css, html } from 'lit';
import type { CellContext, CellDecoration, GridModule } from '@lime-soda/grid';
import type { Drink } from './drinks.ts';

/** Puts a star beside every drink that has sold 9,000 cans. */
export class BestsellerModule implements GridModule<Drink> {
  readonly id = 'bestseller';

  readonly styles = css`
    .star {
      color: var(--ls-color-text-warning);
    }
  `;

  cellDecorator({ column, node }: CellContext<Drink>): CellDecoration | null {
    if (column.colId !== 'name' || !node || node.data.volume < 9_000) return null;
    return {
      suffix: html`<span class="star" role="img" aria-label="Bestseller">★</span>`,
    };
  }
}
