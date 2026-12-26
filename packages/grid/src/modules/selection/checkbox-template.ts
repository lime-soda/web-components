import '@lime-soda/checkbox';
import type { CheckboxChangeDetail } from '@lime-soda/checkbox';
import * as tokens from '@lime-soda/tokens/grid';
import { css, html } from 'lit';

/** What a checkbox should show. Derived, never stored. */
export type SelectionState = 'checked' | 'indeterminate' | 'unchecked';

/**
 * Gives a checkbox the grid's tokens.
 *
 * Needed in both places one is drawn: the header, which takes the module's
 * styles, and the element in each row, whose shadow root they do not reach.
 */
export const checkboxStyles = css`
  .ls-grid-checkbox {
    --checkbox-size: ${tokens.checkbox.size};
    --checkbox-background-checked: ${tokens.checkbox.color};
    --checkbox-disabled-opacity: ${tokens.checkbox.disabledOpacity};
    --checkbox-focus-width: ${tokens.focus.width};
    --checkbox-focus-style: ${tokens.focus.style};
    --checkbox-focus-offset: ${tokens.focus.offset};
    --checkbox-focus-color: ${tokens.focus.color};
  }
`;

/**
 * A checkbox showing the selection's state, which stays the selection's.
 *
 * It refuses the change it reports, so a click the selection answers some other
 * way, such as Shift re-cutting a span, leaves no box ticked that is not selected.
 */
export const selectionCheckboxTemplate = (
  state: SelectionState,
  disabled: boolean,
  onChange: (checked: boolean, shiftKey: boolean) => void,
) =>
  html`<ls-checkbox
    part="selection-checkbox"
    class="ls-grid-checkbox"
    .checked=${state === 'checked'}
    .indeterminate=${state === 'indeterminate'}
    ?disabled=${disabled}
    .label=${state === 'checked' ? 'Deselect' : 'Select'}
    @click=${(event: Event) => event.stopPropagation()}
    @ls-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
      event.preventDefault();
      onChange(event.detail.checked, event.detail.shiftKey);
    }}
  ></ls-checkbox>`;
