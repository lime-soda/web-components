import type { CheckboxChangeDetail } from '@lime-soda/checkbox';
import { html } from 'lit';
import type { SelectionLabels } from './selection-module.js';

/** What a checkbox should show. Derived, never stored. */
export type SelectionState = 'checked' | 'indeterminate' | 'unchecked';

/**
 * A checkbox showing the selection's state, which stays the selection's.
 *
 * It refuses the change it reports, so a click the selection answers some other
 * way, such as Shift re-cutting a span, leaves no box ticked that is not selected.
 *
 * Not a tab stop. The cell it is in has focus, and Space or Enter there ticks it.
 */
export const selectionCheckboxTemplate = (
  state: SelectionState,
  disabled: boolean,
  labels: SelectionLabels,
  onChange: (checked: boolean, shiftKey: boolean) => void,
) =>
  html`<ls-checkbox
    part="selection-checkbox"
    class="ls-grid-checkbox"
    .checked=${state === 'checked'}
    .indeterminate=${state === 'indeterminate'}
    ?disabled=${disabled}
    tabindex="-1"
    aria-label=${state === 'checked' ? labels.deselect : labels.select}
    @click=${(event: Event) => event.stopPropagation()}
    @ls-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
      event.preventDefault();
      onChange(event.detail.checked, event.detail.shiftKey);
    }}
  ></ls-checkbox>`;
