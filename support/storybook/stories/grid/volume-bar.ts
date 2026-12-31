import { CellRendererElement } from '@lime-soda/grid';
import { css, html, nothing } from 'lit';
import { customElement } from 'lit/decorators.js';
import { BUSIEST, type Drink } from './drink-data.js';

/**
 * A bar drawn from the cell's own value.
 *
 * Demonstrates the point of context-based renderers: this element receives no
 * props. It reads its row and column off context, so it repaints when its row
 * ticks and stays inert otherwise.
 */
@customElement('volume-bar')
export class VolumeBar extends CellRendererElement<Drink, number> {
  static override styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      position: relative;
      overflow: hidden;
    }

    .bar {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      background: var(--ls-color-teal-500);
      opacity: 0.35;
      transition: width 400ms cubic-bezier(0.4, 0, 0.2, 1);
    }
  `;

  override render() {
    // Keyed off the data, not off tree metadata: a renderer that consulted
    // `meta.depth` would draw nothing at all when the tree module is not
    // installed, which is not the same question as "is this a group row".
    if (this.data?.parentId === null) return nothing;

    const percentage = Math.min(100, ((this.value ?? 0) / BUSIEST) * 100);

    return html`<div class="bar" style="width: ${percentage}%"></div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'volume-bar': VolumeBar;
  }
}
