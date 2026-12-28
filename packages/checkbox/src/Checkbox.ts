import { iconTemplate } from '@lime-soda/icon';
import * as tokens from '@lime-soda/tokens/checkbox';
import { LitElement, css, html, nothing } from 'lit';
import { property, query } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';

/** The detail of `ls-change`. */
export interface CheckboxChangeDetail {
  /** What the checkbox is changing to. */
  checked: boolean;
  /** Whether Shift was held, for a host where that ticks a run of boxes. */
  shiftKey: boolean;
}

/**
 * A checkbox.
 *
 * A native one underneath, so the keyboard, the role and the state it announces
 * are the browser's. Only the box is drawn here.
 *
 * Named as a native one is, by a `<label>`, `aria-label` or `aria-labelledby`,
 * and submitted with a form under its `name`.
 *
 * @csspart field - The input element, which is the box
 * @csspart icon - The tick or the dash
 *
 * @fires ls-change - It is being ticked or unticked. `detail` is
 * `{ checked, shiftKey }`. Cancel it to keep the state as it is, when the host
 * holds the state and sets `checked` itself.
 *
 * @customElement ls-checkbox
 */
export class Checkbox extends LitElement {
  static readonly formAssociated = true;

  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  static override styles = [
    tokens.props,
    css`
      :host {
        display: inline-grid;
        flex: none;
        width: ${tokens.size};
        height: ${tokens.size};
        vertical-align: middle;
      }

      input,
      svg {
        grid-area: 1 / 1;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
      }

      input {
        appearance: none;
        margin: 0;
        border: ${tokens.border.width} ${tokens.border.style} ${tokens.border.color};
        border-radius: ${tokens.radius};
        background: ${tokens.background};
        cursor: pointer;
      }

      input:is(:checked, :indeterminate) {
        border-color: ${tokens.backgroundChecked};
        background: ${tokens.backgroundChecked};
      }

      input:focus-visible {
        outline: ${tokens.focus.width} ${tokens.focus.style} ${tokens.focus.color};
        outline-offset: ${tokens.focus.offset};
      }

      /* Over the input, which takes the clicks. */
      svg {
        padding: ${tokens.border.width};
        color: ${tokens.mark};
        pointer-events: none;
      }

      :host(:disabled) {
        opacity: ${tokens.disabled.opacity};
      }

      :host(:disabled) input {
        cursor: default;
      }
    `,
  ];

  /** Whether it is ticked. */
  @property({ type: Boolean, reflect: true })
  accessor checked = false;

  /** Neither ticked nor not, as when only some of what it stands for is. */
  @property({ type: Boolean, reflect: true })
  accessor indeterminate = false;

  /** Stops it being changed, and dims it. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /** What a form submits for it while it is ticked. */
  @property()
  accessor value = 'on';

  /*
   * Read from the attributes, which the inherited `ariaLabel` and
   * `ariaLabelledByElements` write to. Redeclaring those would break them.
   */
  @property({ attribute: 'aria-label' })
  private accessor givenLabel: string | null = null;

  @property({ attribute: 'aria-labelledby' })
  private accessor givenLabelledBy: string | null = null;

  // Passed on, as a `-1` is about the input: it is what Tab would stop at.
  @property({ attribute: 'tabindex' })
  private accessor givenTabIndex: string | null = null;

  @query('input')
  private accessor field!: HTMLInputElement;

  private readonly internals = this.attachInternals();
  private checkedAtFirst = false;

  constructor() {
    super();
    this.addEventListener('click', this.passOnClick);
    // A `<label>` added since the last render is not announced to it.
    this.addEventListener('focusin', this.nameField);
  }

  /*
   * `live`, because a click changes the input before this hears of it. Compared
   * with the last value rendered, putting it back would look like no change.
   */
  override render(): unknown {
    const mark = this.indeterminate ? 'minus' : this.checked ? 'check' : undefined;

    return html`<input
        part="field"
        type="checkbox"
        aria-label=${this.givenLabel ?? nothing}
        tabindex=${this.givenTabIndex ?? nothing}
        .checked=${live(this.checked)}
        .indeterminate=${live(this.indeterminate)}
        @click=${this.handleClick}
      />${mark ? iconTemplate(mark) : nothing}`;
  }

  protected override firstUpdated(): void {
    this.checkedAtFirst = this.checked;
  }

  protected override updated(): void {
    // Asked of the element, because a `<fieldset>` can disable it too.
    this.field.disabled = this.matches(':disabled');
    this.internals.setFormValue(this.checked ? this.value : null);
    this.nameField();
  }

  formDisabledCallback(): void {
    this.requestUpdate();
  }

  formResetCallback(): void {
    this.checked = this.checkedAtFirst;
  }

  /** Gives the input the name this has, which does not reach it by itself. */
  private readonly nameField = (): void => {
    if (this.givenLabelledBy !== null) {
      this.field.ariaLabelledByElements = this.ariaLabelledByElements;
    } else {
      // An `aria-label` wins over a `<label>`, as it does natively.
      this.field.ariaLabelledByElements =
        this.givenLabel === null ? ([...this.internals.labels] as Element[]) : null;
    }
  };

  /** A click on its `<label>`, or `click()`, lands here and not on the input. */
  private readonly passOnClick = (event: MouseEvent): void => {
    if (event.composedPath()[0] !== this) return;

    // The input's own click follows, and one is what the page should hear.
    event.stopImmediatePropagation();
    if (!this.field.disabled) this.field.dispatchEvent(new MouseEvent('click', event));
  };

  /** On click and not `change`, which does not say whether Shift was held. */
  private readonly handleClick = (event: MouseEvent): void => {
    const { checked } = event.target as HTMLInputElement;
    const detail: CheckboxChangeDetail = { checked, shiftKey: event.shiftKey };
    const accepted = this.dispatchEvent(new CustomEvent('ls-change', { detail, cancelable: true }));

    if (accepted) {
      this.checked = checked;
      this.indeterminate = false;
    }
    // Puts the input back to what this says, when the host refused.
    this.requestUpdate();
  };
}

/** Registers `ls-checkbox`, unless something already has the name. */
export function defineCheckbox(): void {
  if (!customElements.get('ls-checkbox')) customElements.define('ls-checkbox', Checkbox);
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-checkbox': Checkbox;
  }

  interface HTMLElementEventMap {
    'ls-change': CustomEvent<CheckboxChangeDetail>;
  }
}
