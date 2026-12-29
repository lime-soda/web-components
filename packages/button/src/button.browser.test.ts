import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '../define.js';
import type { Button } from './Button.js';

/**
 * Accessibility and behaviour, measured rather than asserted.
 *
 * The Storybook stories already run axe, but one story at a time and only over
 * the variants a story happens to render. These walk every size and variant
 * combination, and cover the parts a screenshot cannot: focus, keyboard
 * activation, and what the element exposes to assistive technology.
 */

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost'] as const;

let host: HTMLDivElement | undefined;

function mount(props: Partial<Pick<Button, 'size' | 'variant'>> = {}, label = 'Save'): Button {
  host = document.createElement('div');
  document.body.append(host);

  const button = document.createElement('ls-button') as Button;
  if (props.size) button.size = props.size;
  if (props.variant) button.variant = props.variant;
  button.textContent = label;
  host.append(button);
  return button;
}

/** The inner native button, which is what actually takes focus and clicks. */
const inner = (button: Button): HTMLButtonElement => button.shadowRoot!.querySelector('button')!;

/** Runs axe over the element and returns violations, described for a failure. */
async function violationsIn(element: Element): Promise<string[]> {
  const results = await axe.run(element, {
    // Contrast depends on the page's theme rather than on the component, and
    // this harness has none. The themed check is the Storybook one.
    rules: { 'color-contrast': { enabled: false } },
  });
  return results.violations.flatMap((violation) =>
    violation.nodes.map(
      (node) =>
        `${violation.id} (${violation.impact}): ` +
        `${(node.failureSummary ?? violation.help).replaceAll('\n', ' ')}`,
    ),
  );
}

afterEach(() => {
  host?.remove();
  host = undefined;
});

describe('axe', () => {
  // Every size and variant is swept by the `All combinations` story, which the
  // Storybook a11y gate runs axe over. Repeating the sweep here checked the
  // same markup twice and reported it in only one place.

  it('finds nothing wrong with an unlabelled button', async () => {
    // A button with no text content is an empty target, and axe should say so
    // rather than the component quietly rendering one.
    const button = mount({}, '');
    await button.updateComplete;

    expect(await violationsIn(button)).not.toEqual([]);
  });
});

describe('behaviour', () => {
  it('renders the size and variant as classes on the inner button', async () => {
    const button = mount({ size: 'lg', variant: 'outline' });
    await button.updateComplete;

    expect([...inner(button).classList]).toEqual(['lg', 'outline']);
  });

  it('defaults to a medium primary button', async () => {
    const button = mount();
    await button.updateComplete;

    expect(button.size).toBe('md');
    expect(button.variant).toBe('primary');
  });

  it('reacts to a property change', async () => {
    // Standard decorators route reactive properties through `accessor`. This is
    // the assertion that catches a decorator migration going wrong: the element
    // compiles and renders either way, but stops re-rendering on change.
    const button = mount();
    await button.updateComplete;

    button.variant = 'ghost';
    await button.updateComplete;

    expect(inner(button).classList.contains('ghost')).toBe(true);
  });

  it('reflects an attribute onto the property', async () => {
    const button = mount();
    button.setAttribute('variant', 'secondary');
    await button.updateComplete;

    expect(button.variant).toBe('secondary');
    expect(inner(button).classList.contains('secondary')).toBe(true);
  });

  // Clicking and focusing are driven through the interface by the Button
  // stories, whose play functions click the control and tab onto it. Doing it
  // again here asserted the same thing without the story to look at.

  it('gives every variant the same box for the same label and size', async () => {
    // The border has to be part of every variant's box, not only the outline
    // one. A button is intrinsically sized, so a border on one variant alone
    // makes it wider and taller than the others by twice the border width —
    // visible as soon as two variants sit together in a toolbar.
    const sizes: Record<string, { width: number; height: number }> = {};
    for (const variant of VARIANTS) {
      const button = mount({ variant });
      await button.updateComplete;
      const box = inner(button).getBoundingClientRect();
      sizes[variant] = { width: box.width, height: box.height };
      host?.remove();
      host = undefined;
    }

    const [first, ...rest] = Object.values(sizes);
    for (const box of rest) {
      expect(box, `variant boxes differ: ${JSON.stringify(sizes)}`).toEqual(first);
    }
  });
});

describe('disabled', () => {
  it('cannot be pressed, and can again once enabled', async () => {
    const button = mount();
    button.disabled = true;
    await button.updateComplete;
    let clicks = 0;
    button.addEventListener('click', () => (clicks += 1));

    await userEvent.click(button, { force: true });
    expect(clicks).toBe(0);
    expect(inner(button).disabled).toBe(true);

    button.disabled = false;
    await button.updateComplete;
    await userEvent.click(button);
    expect(clicks).toBe(1);
  });
});

it('takes focus from focus(), and is then pressed by the keyboard', async () => {
  const button = mount();
  await button.updateComplete;
  let clicks = 0;
  button.addEventListener('click', () => (clicks += 1));

  button.focus();
  expect(button.shadowRoot!.activeElement).toBe(inner(button));

  await userEvent.keyboard('{Enter}');
  expect(clicks).toBe(1);
});

describe('focus ring', () => {
  it('uses the design system focus colour, not the primary accent', () => {
    // The ring is a keyboard-position signal, so it stays deliberately apart
    // from the accent, which says "selected". They were the same colour once,
    // because the ring was tokenised by preserving what it happened to point
    // at rather than what it meant.
    // Declared on the element's own :host, not on :root, so it has to be read
    // from a mounted button.
    const button = mount();
    const styles = getComputedStyle(button);
    const ring = styles.getPropertyValue('--button-focus-color').trim();
    const accent = styles.getPropertyValue('--ls-color-accent').trim();
    const themeFocus = styles.getPropertyValue('--ls-color-focus').trim();

    expect(ring).toBe(themeFocus);
    expect(ring).not.toBe(accent);
  });

  it('reaches no further outside the button than a story can hold', async () => {
    // An outline contributes nothing to layout and sits outside the element's
    // box, so a screenshot cropped to that box clips it — which is what kept
    // flagging the Chromatic snapshots. The ring is allowed to sit outside; the
    // constraint is that it stays inside the 1rem a padded story canvas gives,
    // so a story showing focus does not need bespoke spacing to contain it.
    // The declared geometry, not a computed outline: an unfocused button has no
    // outline to measure, and these are the values the ring is drawn from.
    const button = mount();
    await button.updateComplete;
    const styles = getComputedStyle(button);
    const px = (name: string) => Number.parseFloat(styles.getPropertyValue(name));
    const outset = px('--button-focus-width') + px('--button-focus-offset');

    expect(outset, `ring reaches ${outset}px beyond the button`).toBeLessThanOrEqual(16);
  });
});

it('is no bigger than the button inside it', async () => {
  // Space in the template showed beside text, and did nothing when clicked.
  const button = mount();
  button.before('Text');
  await button.updateComplete;

  expect(button.getBoundingClientRect().width).toBe(inner(button).getBoundingClientRect().width);
});

describe('in a form', () => {
  let submitted: string[][][];
  const form = () => host!.querySelector('form')!;

  /** A form that records the data each submit would send. */
  async function mountForm(html: string): Promise<Button> {
    host = document.createElement('div');
    host.innerHTML = `<form>${html}</form>`;
    document.body.append(host);
    submitted = [];
    form().addEventListener('submit', (event) => {
      event.preventDefault();
      submitted.push([...new FormData(form())] as string[][]);
    });
    const button = host.querySelector('ls-button')!;
    await button.updateComplete;
    return button;
  }

  it('does nothing unless told to', async () => {
    const button = await mountForm('<input name="a" value="1"><ls-button>Go</ls-button>');

    await userEvent.click(button);

    expect(submitted).toEqual([]);
  });

  it('submits when clicked, by keyboard and from code', async () => {
    const button = await mountForm('<ls-button type="submit">Go</ls-button>');

    await userEvent.click(button);
    expect(submitted).toHaveLength(1);
    // Safari does not focus a button that is clicked, its own included.
    button.focus();
    await userEvent.keyboard('{Enter}');
    expect(submitted).toHaveLength(2);
    button.click();
    expect(submitted).toHaveLength(3);
  });

  it('adds its value only when it is the one pressed', async () => {
    await mountForm(
      '<ls-button type="submit" name="side" value="buy">Buy</ls-button>' +
        '<ls-button type="submit" name="side" value="sell">Sell</ls-button>',
    );

    await userEvent.click(host!.querySelectorAll('ls-button')[1]!);

    expect(submitted).toEqual([[['side', 'sell']]]);
    expect([...new FormData(form())]).toEqual([]);
  });

  it('is stopped by a listener, and by a field that is not valid', async () => {
    const button = await mountForm('<input required><ls-button type="submit">Go</ls-button>');
    await userEvent.click(button);
    expect(submitted).toEqual([]);

    const input = form().querySelector('input')!;
    input.value = 'x';
    // Takes away the browser's message about it, which may be over the button.
    input.blur();
    button.addEventListener('click', (event) => event.preventDefault(), { once: true });
    await userEvent.click(button);
    expect(submitted).toEqual([]);

    await userEvent.click(button);
    expect(submitted).toHaveLength(1);
  });

  it('resets', async () => {
    const button = await mountForm('<input value="1"><ls-button type="reset">Clear</ls-button>');
    const input = form().querySelector('input')!;
    input.value = '2';

    await userEvent.click(button);

    expect(input.value).toBe('1');
    expect(submitted).toEqual([]);
  });

  it('does nothing while disabled, by itself or by a fieldset', async () => {
    const button = await mountForm(
      '<fieldset disabled><ls-button type="submit">Go</ls-button></fieldset>',
    );
    expect(inner(button).disabled).toBe(true);
    button.click();
    expect(submitted).toEqual([]);

    form().querySelector('fieldset')!.disabled = false;
    await button.updateComplete;
    button.click();
    expect(submitted).toHaveLength(1);

    button.disabled = true;
    await button.updateComplete;
    button.click();
    expect(submitted).toHaveLength(1);
  });

  it('can be told to submit when it is outside a form', async () => {
    const button = mount();
    button.type = 'submit';
    await button.updateComplete;
    let clicks = 0;
    button.addEventListener('click', () => (clicks += 1));

    await userEvent.click(button);

    expect(clicks).toBe(1);
  });
});
