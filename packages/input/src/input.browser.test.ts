import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '@lime-soda/button/define';
import '../define.js';
import type { Input } from './Input.js';

/**
 * What the input promises, in a real browser.
 *
 * Its whole reason to exist is to be placed somewhere by a host that has its
 * own rules, so most of these are about the seams rather than the appearance:
 * the value reaching a listener outside the shadow root, the role it announces,
 * and the custom properties a host re-points to make it fit.
 */

let element: Input | undefined;

const mount = (html: string): Input => {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  element = host.firstElementChild as Input;
  return element;
};

const inner = (input: Input) => input.shadowRoot!.querySelector('input')!;

/**
 * What names the field. The elements it points at, or its own `aria-label`.
 *
 * Read here because the test matchers work a name out for themselves, and do not
 * know of `ariaLabelledByElements`.
 */
const nameOf = ({ ariaLabelledByElements, ariaLabel }: Element) =>
  ariaLabelledByElements?.map((element) => element.textContent.trim()).join(' ') ?? ariaLabel;

afterEach(() => {
  element?.parentElement?.remove();
  element = undefined;
});

describe('axe', () => {
  it('finds nothing wrong with a labelled input', async () => {
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    await input.updateComplete;

    const results = await axe.run(input, {
      rules: { 'color-contrast': { enabled: false } },
    });

    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  });
});

describe('behaviour', () => {
  it('announces itself as a text box by default', async () => {
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    await input.updateComplete;

    expect(inner(input).type).toBe('text');
    expect(inner(input).getAttribute('aria-label')).toBe('Instrument');
  });

  it('announces itself as a search box when asked', async () => {
    // A real difference to a reader, and to anything looking for one, so it is
    // the caller's to state rather than something fixed at text.
    const input = mount('<ls-input type="search" aria-label="Filter"></ls-input>');
    await input.updateComplete;

    expect(inner(input).type).toBe('search');
  });

  it('reports its value where a consumer is listening', async () => {
    // On the host, because the inner input's own event stops at the shadow
    // boundary and a consumer listens where it put the element.
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    await input.updateComplete;
    let heard: string | undefined;
    input.addEventListener('ls-input', (event) => {
      heard = (event as CustomEvent<string>).detail;
    });

    input.focusInput();
    await userEvent.keyboard('UKT');

    expect(heard).toBe('UKT');
    expect(input.value).toBe('UKT');
  });

  it('takes the caret and selects what is there', async () => {
    // Selected rather than placed at the end: a host asking for focus is one
    // where typing should replace, such as an editor opened on a value.
    const input = mount('<ls-input aria-label="Instrument" value="UKT 4%"></ls-input>');
    await input.updateComplete;

    input.focusInput();

    expect(input.shadowRoot!.activeElement).toBe(inner(input));
    expect(inner(input).selectionStart).toBe(0);
    expect(inner(input).selectionEnd).toBe('UKT 4%'.length);
  });

  it('forwards inputmode rather than shadowing the DOM property', async () => {
    // HTMLElement already has inputMode, and a reactive accessor over an
    // inherited DOM property breaks the element outright.
    const input = mount('<ls-input inputmode="decimal" aria-label="Price"></ls-input>');
    await input.updateComplete;

    expect(inner(input).getAttribute('inputmode')).toBe('decimal');
  });

  it('disables the input it holds, not just itself', async () => {
    const input = mount('<ls-input disabled aria-label="Instrument"></ls-input>');
    await input.updateComplete;

    expect(inner(input).disabled).toBe(true);
  });
});

describe('a number', () => {
  it('takes a decimal without calling it invalid', async () => {
    const input = mount('<ls-input type="number" aria-label="Price" value="101.25"></ls-input>');
    await input.updateComplete;

    expect(inner(input).type).toBe('number');
    expect(input.validity!.valid).toBe(true);
  });

  it('keeps a lone minus on the way to a number', async () => {
    // The field reports it as empty, and an empty value written back would
    // erase it.
    const input = mount('<ls-input type="number" aria-label="Price" value="5"></ls-input>');
    await input.updateComplete;

    input.typeOver('-');
    await input.updateComplete;
    expect(input.value).toBe('');
    expect(input.validity!.badInput).toBe(true);

    await userEvent.keyboard('12');
    expect(input.value).toBe('-12');
  });
});

describe('typeOver', () => {
  it('replaces what is there and leaves the caret after it', async () => {
    const input = mount('<ls-input aria-label="Instrument" value="UKT"></ls-input>');
    await input.updateComplete;
    const heard: string[] = [];
    input.addEventListener('ls-input', (event) => {
      heard.push((event as CustomEvent<string>).detail);
    });

    input.typeOver('D');
    await userEvent.keyboard('BR');

    expect(heard).toEqual(['D', 'DB', 'DBR']);
  });
});

describe('what a host can reach', () => {
  it('exposes the field as a part', async () => {
    // The seam that lets a grid cell drop the border without this component
    // knowing a grid exists.
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    await input.updateComplete;

    expect(inner(input).getAttribute('part')).toBe('field');
  });

  it('takes its padding from a custom property a host can re-point', async () => {
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    input.style.setProperty('--input-padding', '0px 12px');
    await input.updateComplete;

    expect(getComputedStyle(inner(input)).paddingLeft).toBe('12px');
  });

  it('can have its border removed entirely, which is what a cell editor does', async () => {
    const input = mount('<ls-input aria-label="Instrument"></ls-input>');
    input.style.setProperty('--input-border-width', '0');
    await input.updateComplete;

    expect(getComputedStyle(inner(input)).borderTopWidth).toBe('0px');
  });

  it('marks itself active, so a host can show the input is holding something', async () => {
    const input = mount('<ls-input active aria-label="Filter"></ls-input>');
    await input.updateComplete;

    expect(input.hasAttribute('active')).toBe(true);
    // The active colour differs from the resting one, or the state says nothing.
    const active = getComputedStyle(inner(input)).borderTopColor;
    input.active = false;
    await input.updateComplete;

    expect(getComputedStyle(inner(input)).borderTopColor).not.toBe(active);
  });
});

/** Mounts whatever the test is about, and finds the input in it. */
const mountIn = async (html: string): Promise<Input> => {
  mount(`<div>${html}</div>`);
  const input = element!.querySelector('ls-input')!;
  await input.updateComplete;
  return input;
};

describe('its name', () => {
  it.each([
    ['a label for it', '<label for="box">Price</label><ls-input id="box" value="5"></ls-input>'],
    ['a label around it', '<label>Price <ls-input value="5"></ls-input></label>'],
    ['aria-label', '<ls-input aria-label="Price"></ls-input>'],
    ['aria-labelledby', '<span id="name">Price</span><ls-input aria-labelledby="name"></ls-input>'],
  ])('comes from %s', async (_, html) => {
    const input = await mountIn(html);

    expect(nameOf(inner(input))).toBe('Price');
  });

  it('follows aria-label as it changes, and prefers it to a label', async () => {
    const input = await mountIn('<label>Outer <ls-input></ls-input></label>');

    input.ariaLabel = 'Price';
    await input.updateComplete;
    expect(inner(input).getAttribute('aria-label')).toBe('Price');
    expect(inner(input).ariaLabelledByElements).toBeNull();

    input.ariaLabel = null;
    await input.updateComplete;
    expect(inner(input).ariaLabelledByElements).toEqual([element!.querySelector('label')]);
  });

  it('is found on focus, from a label added later', async () => {
    const input = await mountIn('<ls-input id="box"></ls-input>');
    element!.insertAdjacentHTML('beforeend', '<label for="box">Late</label>');

    input.focus();

    expect(inner(input).ariaLabelledByElements).toEqual([element!.querySelector('label')]);
  });

  it('is somewhere to click that puts the caret in', async () => {
    const input = await mountIn('<label for="box">Price</label><ls-input id="box"></ls-input>');

    await userEvent.click(element!.querySelector('label')!);

    expect(input.shadowRoot!.activeElement).toBe(inner(input));
  });
});

describe('in a form', () => {
  const form = () => element!.querySelector('form')!;

  it('is submitted under its name', async () => {
    const input = await mountIn('<form><ls-input name="price" value="5"></ls-input></form>');
    expect([...new FormData(form())]).toEqual([['price', '5']]);

    input.focusInput();
    await userEvent.keyboard('12');

    expect([...new FormData(form())]).toEqual([['price', '12']]);
  });

  it('holds the form back over text it cannot read', async () => {
    const input = await mountIn('<form><ls-input name="p" type="number"></ls-input></form>');

    input.typeOver('-');
    expect(form().checkValidity()).toBe(false);

    await userEvent.keyboard('1');
    expect(form().checkValidity()).toBe(true);
  });

  it('goes back to how it started when the form is reset', async () => {
    const input = await mountIn(
      '<form><ls-input name="p" type="number" value="5"></ls-input></form>',
    );
    input.typeOver('-');

    form().reset();
    await input.updateComplete;

    expect(input.value).toBe('5');
    expect(inner(input).value).toBe('5');
    expect(form().checkValidity()).toBe(true);
  });

  it('clears text it cannot read when the form is reset', async () => {
    const input = await mountIn('<form><ls-input name="p" type="number"></ls-input></form>');
    input.typeOver('-');

    form().reset();
    await input.updateComplete;

    expect(input.validity!.badInput).toBe(false);
    expect(form().checkValidity()).toBe(true);
  });

  it('is disabled by a fieldset, and enabled with it again', async () => {
    const input = await mountIn(
      '<form><fieldset disabled><ls-input name="p" value="5"></ls-input></fieldset></form>',
    );
    expect(inner(input).disabled).toBe(true);
    expect([...new FormData(form())]).toEqual([]);

    element!.querySelector('fieldset')!.disabled = false;
    await input.updateComplete;

    expect(inner(input).disabled).toBe(false);
  });
});

it('says on the field that what it holds is wrong', async () => {
  const input = await mountIn('<ls-input aria-invalid="true"></ls-input>');
  expect(inner(input).getAttribute('aria-invalid')).toBe('true');

  input.ariaInvalid = null;
  await input.updateComplete;
  expect(inner(input).hasAttribute('aria-invalid')).toBe(false);
});

describe('Enter in a form', () => {
  let submitted: string[][][];
  const form = () => element!.querySelector('form')!;

  /** Presses Enter in the first input, and returns what each submit would send. */
  async function enterIn(html: string, before?: (input: Input) => void): Promise<string[][][]> {
    const input = await mountIn(`<form>${html}</form>`);
    submitted = [];
    form().addEventListener('submit', (event) => {
      event.preventDefault();
      submitted.push([...new FormData(form())] as string[][]);
    });
    await element!.querySelector('ls-button')?.updateComplete;
    before?.(input);
    input.focusInput();
    await userEvent.keyboard('{Enter}');
    return submitted;
  }

  const field = '<ls-input name="p" value="5"></ls-input>';

  it.each(['text', 'search', 'number', 'date'])('submits from a %s field', async (type) => {
    const sent = await enterIn(`<ls-input name="p" type="${type}"></ls-input>`);
    expect(sent).toEqual([[['p', '']]]);
  });

  it('presses the first submit button, native or not', async () => {
    const native = '<button name="b" value="native">Go</button>';
    const own = '<ls-button type="submit" name="b" value="own">Go</ls-button>';
    const plain = '<button type="button">No</button><ls-button>No</ls-button>';
    let clicked = 0;

    await enterIn(field + plain + own + native, () => {
      element!.querySelector('ls-button[name]')!.addEventListener('click', () => (clicked += 1));
    });
    expect(submitted).toEqual([
      [
        ['p', '5'],
        ['b', 'own'],
      ],
    ]);
    expect(clicked).toBe(1);

    element!.remove();
    await enterIn(field + native + own, () => {
      element!.querySelector('button')!.addEventListener('click', () => (clicked += 1));
    });
    expect(submitted).toHaveLength(1);
    expect(clicked).toBe(2);
  });

  it('does nothing when that button is disabled', async () => {
    expect(await enterIn(`${field}<button disabled>Go</button><button>Two</button>`)).toEqual([]);
  });

  it('does nothing from one of several fields with no button', async () => {
    expect(await enterIn(field + field)).toEqual([]);
    element!.remove();
    expect(await enterIn(`${field}<input>`)).toEqual([]);
    element!.remove();
    expect(await enterIn(`${field}<input type="checkbox">`)).toHaveLength(1);
  });

  it('leaves it alone when a listener prevents it', async () => {
    const sent = await enterIn(field, (input) =>
      input.addEventListener('keydown', (event) => event.preventDefault()),
    );
    expect(sent).toEqual([]);
  });

  it('does not submit what the field cannot read', async () => {
    const input = await mountIn('<form><ls-input name="p" type="number"></ls-input></form>');
    let submits = 0;
    form().addEventListener('submit', (event) => {
      event.preventDefault();
      submits += 1;
    });
    input.focusInput();

    await userEvent.keyboard('-{Enter}');
    expect(submits).toBe(0);

    await userEvent.keyboard('5{Enter}');
    expect(submits).toBe(1);
  });

  it('says nothing to a page with no form', async () => {
    const input = await mountIn('<ls-input></ls-input>');
    let events = 0;
    for (const type of ['submit', 'click']) element!.addEventListener(type, () => (events += 1));
    input.focusInput();

    await userEvent.keyboard('{Enter}');

    expect(events).toBe(0);
  });
});
