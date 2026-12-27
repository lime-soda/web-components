---
'@lime-soda/button': minor
'@lime-soda/input': minor
---

Submit a form from `ls-button` and `ls-input`.

- `ls-button` has a `type`: `button`, the default, `submit` or `reset`. One that submits adds
  its `name` and `value` to the form's data. A `<fieldset disabled>` disables it.
- Enter in an `ls-input` presses the form's first submit button, or submits a form that has
  no other field. Before, it did nothing. Prevent the `keydown` to keep it that way.
- `click()` on an `ls-button` presses the button inside, so it does nothing while disabled.
- The space inside `ls-button`, which showed beside text and did nothing when clicked, is gone.
