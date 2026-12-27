import { type Checkbox, type CheckboxChangeDetail, defineCheckbox } from '@lime-soda/checkbox';
import * as tokens from '@lime-soda/tokens/grid';
import { css, html, nothing } from 'lit';
import { type Input, defineInput } from '@lime-soda/input';
import { WRITTEN_DAY, asDate } from '../../columns/resolve-columns.js';
import { checkboxStyles } from '../../theme/checkbox-styles.js';
import { defineElement } from '../../define-elements.js';
import { CellEditorElement } from './cell-editor-element.js';

/**
 * The editors that ship with the module.
 *
 * Text, numbers and dates are each one `ls-input` filling the cell, of the type
 * its column holds. True or false is an `ls-checkbox`.
 *
 * What is not shared is the keys. An editor's Enter, Tab and Escape belong to
 * the edit module, and the field never sees them.
 */
abstract class InputEditor<TValue> extends CellEditorElement<TValue> {
  protected abstract readonly type: Input['type'];

  /** The value as the input's text. */
  protected abstract format(value: TValue): string;

  /** Reports what the text means, once the input has made sense of it. */
  protected abstract report(text: string): void;

  override render(): unknown {
    return html`<ls-input
      exportparts="field: cell-editor"
      class="ls-grid-cell-editor"
      type=${this.type}
      aria-label=${this.label || nothing}
      aria-invalid=${this.invalid ? 'true' : nothing}
      .value=${this.startingText}
      @ls-input=${this.handleInput}
      @wheel=${this.handleWheel}
    ></ls-input>`;
  }

  private get input(): Input | null | undefined {
    return this.shadowRoot?.querySelector<Input>('ls-input');
  }

  private get startingText(): string {
    return this.value === undefined || this.value === null ? '' : this.format(this.value);
  }

  private readonly handleInput = (event: CustomEvent<string>): void => {
    // Text the input cannot read arrives as an empty value, exactly as clearing
    // it does. One is a typo and the other is an answer.
    if (this.input?.validity?.badInput) this.rejectValue();
    else this.report(event.detail);
  };

  /** Scrolling over a focused number input steps it, and nobody means that. */
  private readonly handleWheel = (event: WheelEvent): void => {
    if (this.type === 'number') event.preventDefault();
  };

  override focusEditor(): void {
    if (this.initialInput === undefined) this.input?.focusInput();
    else this.input?.typeOver(this.initialInput);
  }
}

/**
 * A text input.
 *
 * @customElement ls-grid-text-editor
 */
export class TextEditor extends InputEditor<unknown> {
  protected readonly type = 'text';

  protected format(value: unknown): string {
    return String(value);
  }

  protected report(text: string): void {
    this.commitValue(text);
  }
}

/**
 * A number input. Emptying it clears the cell, and a typo leaves it alone.
 *
 * @customElement ls-grid-number-editor
 */
export class NumberEditor extends InputEditor<number | undefined> {
  protected readonly type = 'number';

  protected format(value: number): string {
    return String(value);
  }

  protected report(text: string): void {
    this.commitValue(text === '' ? undefined : Number(text));
  }
}

/**
 * A date input, which edits the day and leaves the rest of the value as it was.
 *
 * A column may hold a Date, an epoch or a string, so what goes back is the kind
 * that came out, at the same time of day. An empty cell is given a Date.
 *
 * @customElement ls-grid-date-editor
 */
export class DateEditor extends InputEditor<unknown> {
  protected readonly type = 'date';

  protected format(value: unknown): string {
    const date = asDate(value);
    if (date === undefined) return '';
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  protected report(text: string): void {
    if (text === '') {
      this.commitValue(undefined);
      return;
    }

    const before = asDate(this.value);
    // Back to the day it started on. The same Date, because another would be
    // announced as a change.
    if (before !== undefined && this.format(before) === text) {
      this.commitValue(this.value);
      return;
    }

    const picked = asDate(text);
    if (picked === undefined) {
      this.rejectValue();
      return;
    }
    if (typeof this.value === 'string' && (!before || WRITTEN_DAY.test(this.value.trim()))) {
      this.commitValue(text);
      return;
    }

    const next = before ? new Date(before) : picked;
    next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());

    if (typeof this.value === 'number') this.commitValue(next.getTime());
    else if (typeof this.value === 'string') this.commitValue(next.toISOString());
    else this.commitValue(next);
  }
}

/**
 * A checkbox, sitting where the cell's text was.
 *
 * An empty cell starts unticked and stays empty unless the box is changed.
 *
 * @customElement ls-grid-boolean-editor
 */
export class BooleanEditor extends CellEditorElement<boolean> {
  static override styles = [
    checkboxStyles,
    css`
      :host {
        display: grid;
        align-content: center;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: ${tokens.cell.padding};
      }

      /* The cell draws the ring, as it does around the other editors. */
      .ls-grid-checkbox {
        --checkbox-focus-width: 0;
      }
    `,
  ];

  constructor() {
    super();
    this.addEventListener('mousedown', this.keepFocus);
  }

  /* Wrapped, so the cell's own `text-align` places the box as it does text. */
  override render(): unknown {
    return html`<div>
      <ls-checkbox
        exportparts="field: cell-editor"
        class="ls-grid-checkbox"
        aria-label=${this.label || nothing}
        .checked=${Boolean(this.value)}
        @ls-change=${this.handleChange}
      ></ls-checkbox>
    </div>`;
  }

  private readonly handleChange = (event: CustomEvent<CheckboxChangeDetail>): void => {
    this.commitValue(event.detail.checked);
  };

  /**
   * Keeps the press from moving focus, which would close the editor.
   *
   * The space around the box takes no focus, and in Safari neither does the box.
   */
  private readonly keepFocus = (event: MouseEvent): void => event.preventDefault();

  override focusEditor(): void {
    const checkbox = this.shadowRoot?.querySelector<Checkbox>('ls-checkbox');
    void checkbox?.updateComplete.then(() => checkbox.focus());
  }
}

/** Registers the editors, and the fields they are made of. */
export function defineEditors(): void {
  defineInput();
  defineCheckbox();
  defineElement('ls-grid-text-editor', TextEditor);
  defineElement('ls-grid-number-editor', NumberEditor);
  defineElement('ls-grid-date-editor', DateEditor);
  defineElement('ls-grid-boolean-editor', BooleanEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    'ls-grid-text-editor': TextEditor;
    'ls-grid-number-editor': NumberEditor;
    'ls-grid-date-editor': DateEditor;
    'ls-grid-boolean-editor': BooleanEditor;
  }
}
