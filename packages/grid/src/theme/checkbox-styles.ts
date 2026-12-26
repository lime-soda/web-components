import * as tokens from '@lime-soda/tokens/grid';
import { css } from 'lit';

/**
 * Gives a checkbox the grid's tokens.
 *
 * Needed in every shadow root that draws one, as styles do not cross into it.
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
