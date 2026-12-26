import { iconTemplate } from '@lime-soda/icon';
import * as tokens from '@lime-soda/tokens/checkbox';
import { LitElement, css, html, nothing } from 'lit';
import { customElement, property } from 'lit/decorators.js';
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
 * @csspart field - The input element, which is the box
 * @csspart icon - The tick or the dash
 *
 * @fires ls-change - It is being ticked or unticked. `detail` is a
 * `CheckboxChangeDetail`. Cancel it to keep the state as it is, when the host
 * holds the state and sets `checked` itself.
 *
 * @customElement ls-checkbox
 */
@customElement('ls-checkbox')
export class Checkbox extends LitElement {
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

      :host([disabled]) {
        opacity: ${tokens.disabled.opacity};
      }

      :host([disabled]) input {
        cursor: default;
      }
    `,
  ];

  @property({ type: Boolean, reflect: true })
  accessor checked = false;

  /** Neither ticked nor not, as when only some of what it stands for is. */
  @property({ type: Boolean, reflect: true })
  accessor indeterminate = false;

  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /** Read out by screen readers, not shown. Says what the box is for. */
  @property()
  accessor label = '';

  /*
   * `live`, because a click changes the input before this hears of it. Compared
   * with the last value rendered, putting it back would look like no change.
   */
  override render(): unknown {
    const mark = this.indeterminate ? 'minus' : this.checked ? 'check' : undefined;

    return html`<input
        part="field"
        type="checkbox"
        aria-label=${this.label || nothing}
        ?disabled=${this.disabled}
        .checked=${live(this.checked)}
        .indeterminate=${live(this.indeterminate)}
        @click=${this.handleClick}
      />${mark ? iconTemplate(mark) : nothing}`;
  }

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

declare global {
  interface HTMLElementTagNameMap {
    'ls-checkbox': Checkbox;
  }
}
