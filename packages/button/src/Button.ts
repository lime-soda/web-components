import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import * as tokens from '@lime-soda/tokens/button';

/**
 * Button element.
 *
 * @slot - Default slot for button content
 * @csspart button - The button
 */
@customElement('ls-button')
export class Button extends LitElement {
  /**
   * The size of the button.
   */
  @property({ type: String })
  accessor size: 'sm' | 'md' | 'lg' = 'md';

  /**
   * The variant of the button.
   */
  @property({ type: String })
  accessor variant: 'primary' | 'secondary' | 'outline' | 'ghost' = 'primary';

  /** Stops it being pressed, and dims it. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  override render() {
    return html`
      <button part="button" class="${this.size} ${this.variant}" ?disabled=${this.disabled}>
        <slot></slot>
      </button>
    `;
  }

  static override styles = [
    tokens.props,
    css`
      button {
        cursor: pointer;
        transition: all ${tokens.motion.transition};
        font-family: inherit;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        outline: none;

        /* Size variants */
        &.sm {
          font: ${tokens.size.smTypography};
          padding: ${tokens.size.smPadding};
          border-radius: ${tokens.size.smBorderRadius};
        }

        &.md {
          font: ${tokens.size.mdTypography};
          padding: ${tokens.size.mdPadding};
          border-radius: ${tokens.size.mdBorderRadius};
        }

        &.lg {
          font: ${tokens.size.lgTypography};
          padding: ${tokens.size.lgPadding};
          border-radius: ${tokens.size.lgBorderRadius};
        }

        /* Color variants */
        &.primary {
          background: ${tokens.variant.primaryBackground};
          color: ${tokens.variant.primaryText};
          border: ${tokens.variant.primaryBorder};

          &:hover:enabled {
            background: ${tokens.variant.primaryBackgroundHover};
          }

          &:active:enabled {
            background: ${tokens.variant.primaryBackgroundActive};
          }
        }

        &.secondary {
          background: ${tokens.variant.secondaryBackground};
          color: ${tokens.variant.secondaryText};
          border: ${tokens.variant.secondaryBorder};

          &:hover:enabled {
            background: ${tokens.variant.secondaryBackgroundHover};
          }

          &:active:enabled {
            background: ${tokens.variant.secondaryBackgroundActive};
          }
        }

        &.outline {
          background: ${tokens.variant.outlineBackground};
          color: ${tokens.variant.outlineText};
          border: ${tokens.variant.outlineBorder};

          &:hover:enabled {
            background: ${tokens.variant.outlineBackgroundHover};
          }

          &:active:enabled {
            background: ${tokens.variant.outlineBackgroundActive};
          }
        }

        &.ghost {
          background: ${tokens.variant.ghostBackground};
          color: ${tokens.variant.ghostText};
          border: ${tokens.variant.ghostBorder};

          &:hover:enabled {
            background: ${tokens.variant.ghostBackgroundHover};
          }

          &:active:enabled {
            background: ${tokens.variant.ghostBackgroundActive};
          }
        }

        &:disabled {
          opacity: ${tokens.disabled.opacity};
          cursor: not-allowed;
        }

        &:focus-visible {
          outline: ${tokens.focus.width} ${tokens.focus.style} ${tokens.focus.color};
          outline-offset: ${tokens.focus.offset};
        }
      }
    `,
  ];
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-button': Button;
  }
}
