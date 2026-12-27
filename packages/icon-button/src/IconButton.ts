import { iconTemplate } from '@lime-soda/icon';
import * as tokens from '@lime-soda/tokens/icon-button';
import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';

/**
 * A button that shows an icon and no text.
 *
 * An icon says nothing to a screen reader, so this always needs an `aria-label`
 * or `aria-labelledby`, and warns in the console without one.
 *
 * @csspart button - The button
 * @csspart icon - The `<svg>`
 *
 * @customElement ls-icon-button
 */
@customElement('ls-icon-button')
export class IconButton extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    tokens.props,
    css`
      :host {
        display: inline-flex;
        flex: none;
        align-items: flex-start;
        vertical-align: middle;
      }

      button {
        display: inline-flex;
        cursor: pointer;
        transition: all ${tokens.motion.transition};
        outline: none;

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

      svg {
        width: ${tokens.iconSize};
        height: ${tokens.iconSize};
        stroke-width: ${tokens.iconStrokeWidth};
      }
    `,
  ];

  /** Which icon to draw, by the name it is registered under. */
  @property({ reflect: true })
  accessor icon = '';

  @property()
  accessor size: 'sm' | 'md' | 'lg' = 'md';

  @property()
  accessor variant: 'primary' | 'secondary' | 'outline' | 'ghost' = 'ghost';

  /** Stops it being pressed, and dims it. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /*
   * Read from the attributes, which the inherited `ariaLabel` and
   * `ariaLabelledByElements` write to. Redeclaring those would break them.
   */
  @property({ attribute: 'aria-label' })
  private accessor givenLabel: string | null = null;

  @property({ attribute: 'aria-labelledby' })
  private accessor givenLabelledBy: string | null = null;

  @query('button')
  private accessor button!: HTMLButtonElement;

  override render(): unknown {
    return html`<button
      part="button"
      class="${this.size} ${this.variant}"
      aria-label=${this.givenLabel ?? nothing}
      ?disabled=${this.disabled}
    >
      ${iconTemplate(this.icon)}
    </button>`;
  }

  protected override firstUpdated(): void {
    if (!this.givenLabel && this.givenLabelledBy === null) {
      console.warn('ls-icon-button needs an aria-label: nothing else says what it does.', this);
    }
  }

  protected override updated(): void {
    this.button.ariaLabelledByElements =
      this.givenLabelledBy === null ? null : this.ariaLabelledByElements;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-icon-button': IconButton;
  }
}
