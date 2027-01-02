# @lime-soda/checkbox

`ls-checkbox` is a checkbox, with a third state for when only some of what it stands for
is ticked. It works in a form as a native one does.

Use it to turn something on or off, or to choose any number of things from a list.

## Install

```sh
npm install @lime-soda/checkbox @lime-soda/tokens lit
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/checkbox/define';
```

The stylesheet has the design tokens every component is made of. An application loads
it once. The theme is light until you [say otherwise](../../support/tokens/#light-and-dark).

`/define` registers the element. `@lime-soda/checkbox` alone has the class and registers
nothing, so import that to extend `Checkbox`, or to call `defineCheckbox()` when you choose.
A name that is already registered is left as it is.

## Example

```html
<label><ls-checkbox name="remember"></ls-checkbox> Remember me</label>
```

```ts
const checkbox = document.querySelector('ls-checkbox')!;
checkbox.addEventListener('ls-change', (event) => {
  console.log(event.detail.checked);
});
```

`ls-change` does not bubble, so listen on the element itself. It is sent just before `checked`
changes, so read the new state from `event.detail.checked`.

## Name

Name it with a `<label>`, or with `aria-label` or `aria-labelledby` where no text is
shown. Clicking the `<label>` ticks it.

```html
<ls-checkbox aria-label="Select Lime No. 4"></ls-checkbox>
```

A `<label>` added after the checkbox has rendered is picked up when the checkbox next
renders or is focused.

## In a form

It is submitted under its `name` attribute while it is ticked. A reset puts it back to how
it started, and a `<fieldset disabled>` around it disables it.

## Holding the state yourself

When your own code decides whether it is ticked, cancel the event and set `checked` from
there:

```ts
checkbox.addEventListener('ls-change', (event) => {
  event.preventDefault();
  store.toggle(row);
});
```

## API

The class is exported as `Checkbox`, and the event's detail as `CheckboxChangeDetail`.

<!-- api element ls-checkbox -->

**Attributes and properties**

| Name            | Type      | Default | Description                                                         |
| --------------- | --------- | ------- | ------------------------------------------------------------------- |
| `checked`       | `boolean` | `false` | Whether it is ticked.                                               |
| `indeterminate` | `boolean` | `false` | Neither ticked nor not, as when only some of what it stands for is. |
| `disabled`      | `boolean` | `false` | Stops it being changed, and dims it.                                |
| `value`         | `string`  | `'on'`  | What a form submits for it while it is ticked.                      |

**Events**

| Event       | Sent when                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ls-change` | It is being ticked or unticked. `detail` is `{ checked, shiftKey }`. Cancel it to keep the state as it is, when the host holds the state and sets `checked` itself. |

**Parts**

| Part    | Description                         |
| ------- | ----------------------------------- |
| `field` | The input element, which is the box |
| `icon`  | The tick or the dash                |

<!-- /api -->

## Styling

Set any of these on the element, or on a class that you give it.

<!-- api tokens ls-checkbox -->

| Property                        | Default                                                    | Description                                                                                                  |
| ------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--checkbox-size`               | `calc(var(--ls-size-space-3) + var(--ls-size-space-half))` | Width and height of the box                                                                                  |
| `--checkbox-radius`             | `var(--ls-size-radius-xs)`                                 | Corner radius                                                                                                |
| `--checkbox-background`         | `var(--ls-color-background-default)`                       | Inside the box while it is empty                                                                             |
| `--checkbox-background-checked` | `var(--ls-color-accent)`                                   | Inside the box, and its outline, while it is ticked or partly ticked                                         |
| `--checkbox-mark`               | `var(--ls-color-text-on-primary)`                          | The tick, or the dash of a partly ticked box                                                                 |
| `--checkbox-border-width`       | `var(--ls-size-border-width-thin)`                         | Thickness of the outline                                                                                     |
| `--checkbox-border-style`       | `var(--ls-size-border-style-solid)`                        | Line style of the outline                                                                                    |
| `--checkbox-border-color`       | `var(--ls-color-text-muted)`                               | Colour of the outline while it is empty. As strong as muted text, because the outline is all there is to see |
| `--checkbox-focus-width`        | `var(--ls-size-border-width-medium)`                       | Thickness of the focus ring                                                                                  |
| `--checkbox-focus-style`        | `var(--ls-size-border-style-solid)`                        | Line style of the focus ring                                                                                 |
| `--checkbox-focus-offset`       | `var(--ls-size-border-width-thin)`                         | Gap between the box and its focus ring                                                                       |
| `--checkbox-focus-color`        | `var(--ls-color-focus)`                                    | Colour of the focus ring                                                                                     |
| `--checkbox-disabled-opacity`   | `0.5`                                                      | Opacity of a box that cannot be ticked                                                                       |

<!-- /api -->
