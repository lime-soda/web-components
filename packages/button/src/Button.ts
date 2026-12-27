import { LitElement, css, html } from 'lit';
import { property, query } from 'lit/decorators.js';
import * as tokens from '@lime-soda/tokens/button';

/**
 * A button, named by the text inside it.
 *
 * @slot - What the button shows
 * @csspart button - The button
 *
 * @customElement ls-button
 */
export class Button extends LitElement {
  static readonly formAssociated = true;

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

  /** What it does to the form it is in. */
  @property()
  accessor type: 'button' | 'submit' | 'reset' = 'button';

  /** What the form submits under its `name` attribute, when this is what submits it. */
  @property()
  accessor value = '';

  @query('button')
  private accessor button!: HTMLButtonElement | null;

  private readonly internals = this.attachInternals();

  /*
   * A button does not see a form outside its shadow root, so it has one of its
   * own that passes on what happens to it. The browser then decides when a press
   * submits, and a listener can prevent it as on any button.
   */
  override render() {
    return html`
      <form @submit=${this.submitForm} @reset=${this.resetForm}>
        <button part="button" class="${this.size} ${this.variant}" type=${this.type}>
          <slot></slot>
        </button>
      </form>
    `;
  }

  protected override updated(): void {
    // Asked of the element, because a `<fieldset>` can disable it too.
    this.button!.disabled = this.matches(':disabled');
  }

  formDisabledCallback(): void {
    this.requestUpdate();
  }

  /** Presses it, as a person would. */
  override click(): void {
    if (this.button) this.button.click();
    else super.click();
  }

  private readonly submitForm = (event: Event): void => {
    event.preventDefault();
    // Only while it submits: a button that was not pressed is not in the data.
    this.internals.setFormValue(this.value);
    this.internals.form?.requestSubmit();
    this.internals.setFormValue(null);
  };

  private readonly resetForm = (event: Event): void => {
    event.preventDefault();
    this.internals.form?.reset();
  };

  static override styles = [
    tokens.props,
    css`
      /* Flex, or the space in the template shows, and does nothing when clicked. */
      :host {
        display: inline-flex;
        align-items: flex-start;
      }

      form {
        display: contents;
      }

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
          border-radius: ${tokens.size.smRadius};
        }

        &.md {
          font: ${tokens.size.mdTypography};
          padding: ${tokens.size.mdPadding};
          border-radius: ${tokens.size.mdRadius};
        }

        &.lg {
          font: ${tokens.size.lgTypography};
          padding: ${tokens.size.lgPadding};
          border-radius: ${tokens.size.lgRadius};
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

/** Registers `ls-button`, unless something already has the name. */
export function defineButton(): void {
  if (!customElements.get('ls-button')) customElements.define('ls-button', Button);
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-button': Button;
  }
}
