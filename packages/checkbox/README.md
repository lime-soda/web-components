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
<ls-checkbox label="Select UKT 4% 2030"></ls-checkbox>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

It does not take part in a form yet, so its value is not submitted with one.

## API

### Attributes and properties

| Name            | Type      | Default | Description                                       |
| --------------- | --------- | ------- | ------------------------------------------------- |
| `checked`       | `boolean` | `false` | Whether it is ticked                              |
| `indeterminate` | `boolean` | `false` | Whether only some of what it stands for is ticked |
| `disabled`      | `boolean` | `false` | Stops it being changed                            |
| `label`         | `string`  | `''`    | The accessible name. There is no visible label    |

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
