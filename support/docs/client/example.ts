import { LitElement, css, html, nothing } from 'lit';

/**
 * A piece of HTML, working, above its code.
 *
 * A form in it is not sent anywhere. What it would have sent is shown instead.
 *
 * @slot - What to show
 * @slot code - The code for it
 */
export class DocsExample extends LitElement {
  static override properties = { sent: { state: true } };

  static override styles = css`
    :host {
      display: block;
      border: var(--ls-size-border-width-thin) solid var(--ls-color-border-default);
      border-radius: var(--ls-radius-lg);
      overflow: clip;
    }

    .stage {
      padding: var(--ls-spacing-layout-lg);
      font: var(--ls-typography-body-default);
    }

    output {
      display: block;
      padding: var(--ls-spacing-component-md) var(--ls-spacing-layout-lg);
      border-top: var(--ls-size-border-width-thin) solid var(--ls-color-border-default);
      color: var(--ls-color-text-success);
      background: var(--ls-color-background-success-subtle);
      font: var(--ls-typography-body-default);
    }
  `;

  declare private sent: string | undefined;

  constructor() {
    super();
    this.sent = undefined;
  }

  private onSubmit = (event: Event) => {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.sent = [...data]
      .map(([name, value]) => `${name}: ${typeof value === 'string' ? value : value.name}`)
      .join(', ');
  };

  override render() {
    return html`
      <div class="stage" @submit=${this.onSubmit}><slot></slot></div>
      <div aria-live="polite">
        ${this.sent === undefined ? nothing : html`<output>Sent ${this.sent}</output>`}
      </div>
      <slot name="code"></slot>
    `;
  }
}
