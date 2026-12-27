import * as tokens from '@lime-soda/tokens/input';
import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, query } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';

/**
 * A single-line text input.
 *
 * Deliberately thin. It draws a box, holds a value, and says what it is — and
 * leaves keys alone, because what a key means belongs to whoever put the input
 * somewhere. A cell editor wants Enter, Tab and Escape; a filter box wants the
 * grid never to see them; a form wants neither. An input that tried to own all
 * three would need a mode flag and would be three components wearing one name.
 *
 * Named as a native input is, by a `<label>`, `aria-label` or `aria-labelledby`,
 * and submitted with a form under its `name`.
 *
 * Everything visual comes from `--input-*`, and the field itself is exposed as
 * a part. That is what lets a host place this somewhere with its own rules —
 * the grid drops the border and the padding for a cell editor, and keeps them
 * for a column filter — without this component knowing either context exists.
 *
 * @csspart field - The input element itself
 *
 * @cssprop --input-padding - Inside the input, around its text
 * @cssprop --input-radius - Corner radius
 * @cssprop --input-background - The well the text sits in
 * @cssprop --input-text - The text the reader types
 * @cssprop --input-placeholder - The hint shown while the input is empty
 * @cssprop --input-border-width - Thickness of the outline
 * @cssprop --input-border-color - Colour of the outline at rest
 * @cssprop --input-border-color-active - Colour of the outline when `active` is set
 * @cssprop --input-focus-width - Thickness of the focus ring
 * @cssprop --input-focus-offset - Gap between the input and its focus ring
 * @cssprop --input-focus-color - Colour of the focus ring
 *
 * @fires ls-input - The value changed. `detail` is the new value.
 *
 * @customElement ls-input
 */
@customElement('ls-input')
export class Input extends LitElement {
  static readonly formAssociated = true;

  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    tokens.props,
    css`
      :host {
        display: inline-flex;
        min-width: 0;
      }

      input {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        margin: 0;
        padding: ${tokens.padding};
        border: ${tokens.border.width} ${tokens.border.style} ${tokens.border.color};
        border-radius: ${tokens.radius};
        background: ${tokens.background};
        color: ${tokens.text};
        font-family: ${tokens.font.family};
        font-size: ${tokens.font.size};
        font-variant-numeric: ${tokens.font.numericVariant};
      }

      /* The arrow keys still step. The buttons take width a dense column lacks. */
      input[type='number'] {
        appearance: textfield;
      }

      input::-webkit-inner-spin-button,
      input::-webkit-outer-spin-button {
        appearance: none;
        margin: 0;
      }

      input::placeholder {
        color: ${tokens.placeholder};
      }

      input:focus-visible {
        outline: ${tokens.focus.width} ${tokens.focus.style} ${tokens.focus.color};
        outline-offset: ${tokens.focus.offset};
      }

      /* Holding something worth noticing — a filter that is narrowing a list. */
      :host([active]) input {
        border-color: ${tokens.border.colorActive};
      }

      :host(:disabled) {
        opacity: ${tokens.disabled.opacity};
      }
    `,
  ];

  /**
   * Mirrors the input's own `type`, and with it the role it is announced as.
   *
   * A search field is a `searchbox` rather than a `textbox`, which is a real
   * difference to a reader and to anything looking for one, so it is the
   * caller's to state rather than something to fix at `text`.
   *
   * `number` and `date` are the browser's own, so `value` is what they make of
   * the text: a plain number, or a day as `yyyy-mm-dd`. It is empty both when
   * there is nothing there and when what is there is unfinished, and `validity`
   * tells the two apart.
   */
  @property({ reflect: true })
  accessor type: 'text' | 'search' | 'number' | 'date' = 'text';

  @property()
  accessor value = '';

  @property()
  accessor placeholder = '';

  /** Set when the input holds something the host wants to draw attention to. */
  @property({ type: Boolean, reflect: true })
  accessor active = false;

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

  /*
   * `inputmode` is forwarded from the host's own attribute rather than declared
   * as a property. HTMLElement already has `inputMode`, and shadowing an
   * inherited DOM property with a reactive accessor breaks the element outright
   * — the same trap that stopped `scrollLeft` being used as a property name in
   * the grid. A host writes the attribute; this passes it on.
   */

  @query('input')
  private accessor field!: HTMLInputElement | null;

  private readonly internals = this.attachInternals();

  constructor() {
    super();
    // A `<label>` added since the last render is not announced to it.
    this.addEventListener('focusin', this.nameField);
  }

  /** The field's own validity. `badInput` is text its type cannot read. */
  get validity(): ValidityState | undefined {
    return this.field?.validity;
  }

  /*
   * `live`, because a number field holding "-" reports an empty value. Compared
   * with the last value rendered that is a change, and writing it back would
   * erase what is being typed.
   */
  override render(): unknown {
    return html`<input
      part="field"
      type=${this.type}
      aria-label=${this.givenLabel ?? nothing}
      placeholder=${this.placeholder}
      inputmode=${this.getAttribute('inputmode') ?? nothing}
      step=${this.type === 'number' ? 'any' : nothing}
      .value=${live(this.value)}
      @input=${this.handleInput}
    />`;
  }

  protected override updated(): void {
    // Asked of the element, because a `<fieldset>` can disable it too.
    this.field!.disabled = this.matches(':disabled');
    this.nameField();
    this.tellForm();
  }

  formDisabledCallback(): void {
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';
    // Straight to the field as well: text it could not read left `value` empty, so
    // rendering would see nothing to change.
    if (this.field) this.field.value = this.value;
    this.requestUpdate();
  }

  /** Gives the field the name this has, which does not reach it by itself. */
  private readonly nameField = (): void => {
    if (!this.field) return;
    if (this.givenLabelledBy !== null) {
      this.field.ariaLabelledByElements = this.ariaLabelledByElements;
    } else {
      // An `aria-label` wins over a `<label>`, as it does natively.
      this.field.ariaLabelledByElements =
        this.givenLabel === null ? ([...this.internals.labels] as Element[]) : null;
    }
  };

  /** What to submit, and whether the field can read what is in it. */
  private tellForm(): void {
    const field = this.field!;
    this.internals.setFormValue(this.value);
    this.internals.setValidity(field.validity, field.validationMessage, field);
  }

  /**
   * Puts the caret in, selecting what is there.
   *
   * Selected rather than placed at the end, because the callers that ask for
   * focus programmatically are the ones where typing should replace: an editor
   * opened on a value means "change this".
   */
  focusInput(): void {
    this.field?.focus();
    this.field?.select();
  }

  /**
   * Puts the caret in and types over what is there, as the keyboard would.
   *
   * For a host that received the first key itself. Setting `value` is not the
   * same: a number field refuses a lone minus as a value but accepts it typed.
   */
  typeOver(text: string): void {
    this.focusInput();
    // Deprecated, with no replacement: nothing else enters text as an edit.
    document.execCommand('insertText', false, text);
  }

  private readonly handleInput = (event: Event): void => {
    const next = (event.target as HTMLInputElement).value;
    this.value = next;
    // Here as well as on update: text it cannot read may leave `value` as it was.
    this.tellForm();
    // Re-dispatched from the host: the input's own event stops at this shadow
    // boundary, and a consumer listens where it put the element.
    this.dispatchEvent(new CustomEvent('ls-input', { detail: next }));
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-input': Input;
  }
}
