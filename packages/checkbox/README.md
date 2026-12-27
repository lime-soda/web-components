# @lime-soda/checkbox

A checkbox for the Lime Soda design system.

## Installation

```bash
npm install @lime-soda/checkbox
```

## Usage

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/checkbox';
```

```html
<label><ls-checkbox name="remember"></ls-checkbox> Remember me</label>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

Name it as you would a native checkbox: with a `<label>`, or with `aria-label` or
`aria-labelledby` where no text is shown. Clicking the `<label>` ticks it.

```html
<ls-checkbox aria-label="Select UKT 4% 2030"></ls-checkbox>
```

A `<label>` added after the checkbox has rendered is picked up when the checkbox
next renders or is focused.

In a form it is submitted under its `name` attribute while it is ticked, goes back to
how it started on a reset, and is disabled by a `<fieldset disabled>` around it.

## API

### Attributes and properties

| Name            | Type      | Default | Description                                       |
| --------------- | --------- | ------- | ------------------------------------------------- |
| `checked`       | `boolean` | `false` | Whether it is ticked                              |
| `indeterminate` | `boolean` | `false` | Whether only some of what it stands for is ticked |
| `disabled`      | `boolean` | `false` | Stops it being changed                            |
| `value`         | `string`  | `'on'`  | What a form submits for it while it is ticked     |

### Events

| Event       | Detail                  | Sent when                      |
| ----------- | ----------------------- | ------------------------------ |
| `ls-change` | `{ checked, shiftKey }` | It is being ticked or unticked |

`ls-change` does not bubble, so listen on the element itself. When your own code
holds the state, cancel the event and set `checked` from there:

```ts
checkbox.addEventListener('ls-change', (event) => {
  event.preventDefault();
  store.toggle(row);
});
```

## Styling

Every part of its appearance is a `--checkbox-*` custom property, set on the
element. The full list is in `custom-elements.json`. The box is `::part(field)` and
the tick is `::part(icon)`.
