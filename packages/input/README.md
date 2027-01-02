# @lime-soda/input

`ls-input` is a field for one line of text, a number, a date or a search. It works in a
form as a native one does.

It draws the field and nothing around it, so the label, any help and any error message
are yours to add.

## Install

```sh
npm install @lime-soda/input @lime-soda/tokens lit
```

```ts
import '@lime-soda/tokens/variables.css';
import '@lime-soda/input/define';
```

The stylesheet has the design tokens every component is made of. An application loads
it once. The theme is light until you [say otherwise](../../support/tokens/#light-and-dark).

`/define` registers the element. `@lime-soda/input` alone has the class and registers
nothing, so import that to extend `Input`, or to call `defineInput()` when you choose. A
name that is already registered is left as it is.

## Example

```html
<label for="instrument">Instrument</label>
<ls-input id="instrument" name="instrument" placeholder="Lime No. 4"></ls-input>
```

```ts
const input = document.querySelector('ls-input')!;
input.addEventListener('ls-input', () => {
  console.log(input.value);
});
```

`ls-input` is sent on every change. It does not bubble, so listen on the element itself.
Its `detail` is the new `value`.

## Name

Name it with a `<label>`, or with `aria-label` or `aria-labelledby` where no text is
shown. A placeholder is not a name. A `<label>` added after the input has rendered is
picked up when the input next renders or is focused.

Set `aria-invalid="true"` when what it holds is wrong, and screen readers say so.

## Numbers and dates

`value` is always a string. That of a number is plain digits and that of a date is
`yyyy-mm-dd`, whatever the reader's locale shows.

It is empty when there is nothing there, and also when what is there cannot be read, such
as a lone minus. `validity.badInput` tells the two apart:

```ts
if (input.validity?.badInput) showError('Enter a number');
```

An `inputmode` attribute is passed on to the field, and is read when it renders.

## In a form

It is submitted under its `name` attribute. A reset puts it back to its `value` attribute,
and a `<fieldset disabled>` around it disables it. Text it cannot read stops the form
being submitted.

Enter presses the form's first submit button, native or `ls-button`. A form with no submit
button is submitted if this is its only field. To keep Enter for something else, prevent it:

```ts
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') event.preventDefault();
});
```

## API

The class is exported as `Input`.

<!-- api element ls-input -->

**Attributes and properties**

| Name          | Type                                       | Default  | Description                                                             |
| ------------- | ------------------------------------------ | -------- | ----------------------------------------------------------------------- |
| `type`        | `'text' \| 'search' \| 'number' \| 'date'` | `'text'` | What it accepts, and what screen readers call it.                       |
| `value`       | `string`                                   | `''`     | What it holds. A number is plain digits, and a date is `yyyy-mm-dd`.    |
| `placeholder` | `string`                                   | `''`     | The hint shown while it is empty.                                       |
| `active`      | `boolean`                                  | `false`  | Set when the input holds something the host wants to draw attention to. |
| `disabled`    | `boolean`                                  | `false`  | Stops it being typed into, and dims it.                                 |

**Properties**

| Name       | Type                         | Description                                                        |
| ---------- | ---------------------------- | ------------------------------------------------------------------ |
| `validity` | `ValidityState \| undefined` | The field's own validity. `badInput` is text its type cannot read. |

**Methods**

| Method                   | Description                                                            |
| ------------------------ | ---------------------------------------------------------------------- |
| `focusInput()`           | Puts the caret in, selecting what is there.                            |
| `typeOver(text: string)` | Puts the caret in and types over what is there, as the keyboard would. |

**Events**

| Event      | Sent when                                     |
| ---------- | --------------------------------------------- |
| `ls-input` | The value changed. `detail` is the new value. |

**Parts**

| Part    | Description              |
| ------- | ------------------------ |
| `field` | The input element itself |

<!-- /api -->

## Styling

Set any of these on the element, or on a class that you give it.

<!-- api tokens ls-input -->

| Property                       | Default                                            | Description                                                                                                      |
| ------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `--input-font-family`          | `var(--ls-font-family-sans)`                       | Typeface of the input's own text                                                                                 |
| `--input-font-size`            | `var(--ls-font-size-sm)`                           | Size of the input's own text                                                                                     |
| `--input-font-numeric-variant` | `var(--ls-font-numeric-variant)`                   | font-variant-numeric, so a column of figures aligns on the decimal                                               |
| `--input-padding`              | `var(--ls-size-space-half) var(--ls-size-space-1)` | Inside the input, around its text                                                                                |
| `--input-radius`               | `var(--ls-radius-sm)`                              | Corner radius                                                                                                    |
| `--input-background`           | `var(--ls-color-background-default)`               | The well the text sits in                                                                                        |
| `--input-text`                 | `var(--ls-color-text-default)`                     | The text the reader types                                                                                        |
| `--input-placeholder`          | `var(--ls-color-text-muted)`                       | The hint shown while the input is empty                                                                          |
| `--input-border-width`         | `var(--ls-size-border-width-thin)`                 | Thickness of the outline                                                                                         |
| `--input-border-style`         | `var(--ls-size-border-style-solid)`                | Line style of the border                                                                                         |
| `--input-border-color`         | `var(--ls-color-text-muted)`                       | Colour of the outline at rest. As strong as muted text, because the outline is all that shows where the field is |
| `--input-border-color-active`  | `var(--ls-color-focus)`                            | Colour of the outline when the input holds something worth noticing                                              |
| `--input-focus-width`          | `var(--ls-size-border-width-medium)`               | Thickness of the focus ring                                                                                      |
| `--input-focus-style`          | `var(--ls-size-border-style-solid)`                | Line style of the focus ring                                                                                     |
| `--input-focus-offset`         | `var(--ls-size-border-width-thin)`                 | Gap between the input and its focus ring                                                                         |
| `--input-focus-color`          | `var(--ls-color-focus)`                            | Colour of the focus ring                                                                                         |
| `--input-disabled-opacity`     | `0.5`                                              | Opacity of an input that cannot be typed into                                                                    |

<!-- /api -->
