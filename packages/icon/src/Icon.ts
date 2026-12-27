import * as tokens from '@lime-soda/tokens/icon';
import { LitElement, css } from 'lit';
import { property } from 'lit/decorators.js';
import { iconTemplate } from './icons.js';

/**
 * An icon, by name.
 *
 * Always hidden from assistive technology. What an icon means is for the text
 * beside it, or the control it sits in, to say.
 *
 * @csspart icon - The `<svg>`
 *
 * @customElement ls-icon
 */
export class Icon extends LitElement {
  static override styles = [
    tokens.props,
    css`
      :host {
        display: inline-flex;
        flex: none;
        width: ${tokens.size};
        height: ${tokens.size};
        color: ${tokens.color};
      }

      svg {
        width: 100%;
        height: 100%;
        stroke-width: ${tokens.strokeWidth};
      }
    `,
  ];

  /** Which icon to draw. A name nothing is registered under draws nothing. */
  @property({ reflect: true })
  accessor name = '';

  override render(): unknown {
    return iconTemplate(this.name);
  }
}

/** Registers `ls-icon`, unless something already has the name. */
export function defineIcon(): void {
  if (!customElements.get('ls-icon')) customElements.define('ls-icon', Icon);
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-icon': Icon;
  }
}
