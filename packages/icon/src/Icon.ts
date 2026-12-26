import * as tokens from '@lime-soda/tokens/icon';
import { LitElement, css } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import { iconTemplate } from './icons.js';

/**
 * An icon, by name.
 *
 * Hidden from assistive technology unless it has a `label`, because most icons
 * sit beside text, or inside a control, that already says what they mean.
 *
 * @csspart icon - The `<svg>`
 *
 * @customElement ls-icon
 */
@customElement('ls-icon')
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

  /** What the icon means, when nothing beside it says so. */
  @property()
  accessor label = '';

  override render(): unknown {
    return iconTemplate(this.name, this.label);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-icon': Icon;
  }
}
