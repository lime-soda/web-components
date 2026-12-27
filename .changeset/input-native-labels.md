---
'@lime-soda/input': minor
---

Name `ls-input` and use it in a form as you would a native input.

- **Breaking:** `label` is gone. Use a `<label>`, `aria-label` or `aria-labelledby`.
- It is submitted under its `name`, goes back to its `value` attribute on a reset, and
  is disabled by a `<fieldset disabled>`.
- Text it cannot read, such as a lone minus in a number, stops a form being submitted.
- `focus()` now puts the caret in the field.
