import { LitElement, css, html } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import * as tokens from '@lime-soda/tokens/button';

/**
 * A button, named by the text inside it.
 *
 * @slot - What the button shows
 * @csspart button - The button
 */
@customElement('ls-button')
export class Button extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  /** How big it is. */
  @property({ type: String })
  accessor size: 'sm' | 'md' | 'lg' = 'md';

  /** How much it stands out. */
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
          background: ${tokens.primary.background};
          color: ${tokens.primary.text};
          border: ${tokens.primary.border};

          &:hover:enabled {
            background: ${tokens.primary.backgroundHover};
          }

          &:active:enabled {
            background: ${tokens.primary.backgroundActive};
          }
        }

        &.secondary {
          background: ${tokens.secondary.background};
          color: ${tokens.secondary.text};
          border: ${tokens.secondary.border};

          &:hover:enabled {
            background: ${tokens.secondary.backgroundHover};
          }

          &:active:enabled {
            background: ${tokens.secondary.backgroundActive};
          }
        }

        &.outline {
          background: ${tokens.outline.background};
          color: ${tokens.outline.text};
          border: ${tokens.outline.border};

          &:hover:enabled {
            background: ${tokens.outline.backgroundHover};
          }

          &:active:enabled {
            background: ${tokens.outline.backgroundActive};
          }
        }

        &.ghost {
          background: ${tokens.ghost.background};
          color: ${tokens.ghost.text};
          border: ${tokens.ghost.border};

          &:hover:enabled {
            background: ${tokens.ghost.backgroundHover};
          }

          &:active:enabled {
            background: ${tokens.ghost.backgroundActive};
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
