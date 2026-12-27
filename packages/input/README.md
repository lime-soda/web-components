# @lime-soda/input

A single-line text input for the Lime Soda design system.

## Installation

```bash
npm install @lime-soda/input
```

## Usage

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/input';
```

```html
<label for="instrument">Instrument</label>
<ls-input id="instrument" name="instrument" placeholder="UKT 4% 2030"></ls-input>
```

The stylesheet defines the design tokens every component is built on, and an
application loads it once.

```ts
import type { Input } from '@lime-soda/input';

const input = document.querySelector<Input>('ls-input')!;
input.addEventListener('ls-input', (event) => {
  console.log((event as CustomEvent<string>).detail);
});
```

The input draws a box, holds a value and says what it is. What a key means is
left to whoever places it: keyboard events pass through untouched.

Name it as you would a native input: with a `<label>`, or with `aria-label` or
`aria-labelledby` where no text is shown. A `<label>` added after the input has
rendered is picked up when the input next renders or is focused.

In a form it is submitted under its `name` attribute, goes back to its `value`
attribute on a reset, and is disabled by a `<fieldset disabled>` around it. Text it
cannot read, such as a lone minus in a number, stops the form being submitted. Enter
does not submit the form: listen for the key if yours should.

## API

### Attributes and properties

| Name          | Type                                       | Default  | Description                                     |
| ------------- | ------------------------------------------ | -------- | ----------------------------------------------- |
| `value`       | `string`                                   | `''`     | The text                                        |
| `placeholder` | `string`                                   | `''`     | The hint shown while it is empty                |
| `type`        | `'text' \| 'search' \| 'number' \| 'date'` | `'text'` | What it accepts, and what it is announced as    |
| `active`      | `boolean`                                  | `false`  | Marks an input holding something worth noticing |
| `disabled`    | `boolean`                                  | `false`  | Stops it being typed into                       |

An `inputmode` attribute is passed on to the field, and is read when it renders.

The `value` of a number is plain digits and that of a date is `yyyy-mm-dd`,
whatever the reader's locale shows. It is empty when there is nothing there, and
also when what is there cannot be read. `validity.badInput` tells the two apart.

`focusInput()` focuses the field and selects its text. `typeOver(text)` does the
same and then replaces it, as typing would.

### Events

| Event      | Detail          | Sent when         |
| ---------- | --------------- | ----------------- |
| `ls-input` | The new `value` | The value changed |

`ls-input` does not bubble, so listen on the element itself.

## Styling

Every part of its appearance is an `--input-*` custom property, set on the
element. The full list is in `custom-elements.json`. The field is
`::part(field)`.

```css
ls-input {
  --input-border-width: 0;
  --input-padding: 0 8px;
}
```
