import { LitElement, css, html } from 'lit';

const KEY = 'color-scheme';
const dark = () => matchMedia('(prefers-color-scheme: dark)');

/**
 * Switches the site between light and dark.
 *
 * It follows the reader's own setting until pressed. Choosing what that setting already
 * is goes back to following it.
 */
export class DocsScheme extends LitElement {
  static override properties = { shown: { state: true } };

  static override styles = css`
    :host {
      display: inline-flex;
    }
  `;

  /** The one on screen. Not known on the server, which cannot see the reader's setting. */
  declare private shown: 'light' | 'dark' | undefined;

  constructor() {
    super();
    this.shown = undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    dark().addEventListener('change', this.read);
    window.addEventListener('storage', this.read);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    dark().removeEventListener('change', this.read);
    window.removeEventListener('storage', this.read);
  }

  override firstUpdated() {
    this.read();
  }

  private read = () => {
    const stored = localStorage.getItem(KEY);
    document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!.content =
      stored ?? 'light dark';
    this.shown = (stored ?? (dark().matches ? 'dark' : 'light')) as 'light' | 'dark';
  };

  private toggle = () => {
    const next = this.shown === 'dark' ? 'light' : 'dark';
    if ((next === 'dark') === dark().matches) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, next);
    this.read();
  };

  override render() {
    const next = this.shown === 'dark' ? 'light' : 'dark';
    return html`<ls-icon-button
      icon=${next === 'light' ? 'sun' : 'moon'}
      aria-label=${`Switch to ${next}`}
      @click=${this.toggle}
    ></ls-icon-button>`;
  }
}
