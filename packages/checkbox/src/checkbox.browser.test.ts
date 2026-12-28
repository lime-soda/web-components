import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '../define.js';
import type { Checkbox, CheckboxChangeDetail } from './Checkbox.js';

let element: Checkbox | undefined;

const mount = async (attributes = ''): Promise<Checkbox> => {
  const host = document.createElement('div');
  host.innerHTML = `<ls-checkbox aria-label="Select" ${attributes}></ls-checkbox>`;
  document.body.append(host);
  element = host.querySelector('ls-checkbox')!;
  await element.updateComplete;
  return element;
};

const field = (checkbox: Checkbox) => checkbox.shadowRoot!.querySelector('input')!;
/**
 * What names the box. The elements it points at, or its own `aria-label`.
 *
 * Read here because the test matchers work a name out for themselves, and do not
 * know of `ariaLabelledByElements`.
 */
const nameOf = ({ ariaLabelledByElements, ariaLabel }: Element) =>
  ariaLabelledByElements?.map((element) => element.textContent.trim()).join(' ') ?? ariaLabel;

const mark = (checkbox: Checkbox) => checkbox.shadowRoot!.querySelector('path')?.getAttribute('d');

const listen = (checkbox: Checkbox, refuse = false) => {
  const heard: CheckboxChangeDetail[] = [];
  checkbox.addEventListener('ls-change', (event) => {
    heard.push((event as CustomEvent<CheckboxChangeDetail>).detail);
    if (refuse) event.preventDefault();
  });
  return heard;
};

afterEach(() => {
  element?.parentElement?.remove();
  element = undefined;
});

it.each(['', 'checked', 'indeterminate', 'disabled'])(
  'has no accessibility violations (%s)',
  async (attributes) => {
    const results = await axe.run(await mount(attributes), {
      rules: { 'color-contrast': { enabled: false } },
    });

    expect(results.violations.map((violation) => violation.id)).toEqual([]);
  },
);

it('is ticked by a click, and says so', async () => {
  const checkbox = await mount();
  const heard = listen(checkbox);

  await userEvent.click(field(checkbox));

  expect(checkbox.checked).toBe(true);
  expect(field(checkbox).checked).toBe(true);
  expect(heard).toEqual([{ checked: true, shiftKey: false }]);
});

it('is ticked by Space, once focused', async () => {
  const checkbox = await mount();

  checkbox.focus();
  await userEvent.keyboard(' ');

  expect(checkbox.checked).toBe(true);
});

it('says when Shift was held', async () => {
  const checkbox = await mount();
  const heard = listen(checkbox);

  await userEvent.click(field(checkbox), { modifiers: ['Shift'] });

  expect(heard).toEqual([{ checked: true, shiftKey: true }]);
});

it('goes from partly ticked to ticked', async () => {
  const checkbox = await mount('indeterminate');
  const partly = mark(checkbox);
  expect(field(checkbox).indeterminate).toBe(true);

  await userEvent.click(field(checkbox));

  expect(checkbox.indeterminate).toBe(false);
  expect(checkbox.checked).toBe(true);
  expect(mark(checkbox)).not.toBe(partly);
});

it('does nothing when disabled', async () => {
  const checkbox = await mount('disabled');
  const heard = listen(checkbox);

  await userEvent.click(field(checkbox), { force: true });

  expect(checkbox.checked).toBe(false);
  expect(heard).toEqual([]);
});

describe('a host that holds the state', () => {
  it.each(['', 'checked', 'indeterminate'])('can refuse a change (%s)', async (attributes) => {
    const checkbox = await mount(attributes);
    listen(checkbox, true);
    const before = [checkbox.checked, checkbox.indeterminate];

    await userEvent.click(field(checkbox));
    await checkbox.updateComplete;

    expect([checkbox.checked, checkbox.indeterminate]).toEqual(before);
    expect([field(checkbox).checked, field(checkbox).indeterminate]).toEqual(before);
  });

  it('can set it while the click is still being handled', async () => {
    const checkbox = await mount();
    checkbox.addEventListener('ls-change', (event) => {
      event.preventDefault();
      checkbox.checked = true;
    });

    await userEvent.click(field(checkbox));

    expect(field(checkbox).checked).toBe(true);
  });
});

it('takes its size and colours from its tokens', async () => {
  const checkbox = await mount('checked');
  checkbox.style.cssText = '--checkbox-size: 30px; --checkbox-background-checked: rgb(1, 2, 3)';

  expect(checkbox.getBoundingClientRect().width).toBe(30);
  expect(getComputedStyle(field(checkbox)).backgroundColor).toBe('rgb(1, 2, 3)');
});

/** Mounts whatever the test is about, and finds the checkbox in it. */
const mountIn = async (html: string): Promise<Checkbox> => {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  element = host.querySelector('ls-checkbox')!;
  await element.updateComplete;
  // So that `afterEach`, which removes the parent, takes all of it.
  mounted = host;
  return element;
};

let mounted: HTMLElement | undefined;
afterEach(() => {
  mounted?.remove();
  mounted = undefined;
});

it('passes its tabindex on to the input, and stops when it is taken away', async () => {
  const checkbox = await mount('tabindex="-1"');
  expect(field(checkbox).getAttribute('tabindex')).toBe('-1');

  checkbox.removeAttribute('tabindex');
  await checkbox.updateComplete;
  expect(field(checkbox).hasAttribute('tabindex')).toBe(false);
});

describe('its name', () => {
  it.each([
    ['a label for it', '<label for="box">Remember me</label><ls-checkbox id="box"></ls-checkbox>'],
    ['a label around it', '<label>Remember me <ls-checkbox></ls-checkbox></label>'],
    ['aria-label', '<ls-checkbox aria-label="Remember me"></ls-checkbox>'],
    [
      'aria-labelledby',
      '<span id="name">Remember me</span><ls-checkbox aria-labelledby="name"></ls-checkbox>',
    ],
  ])('comes from %s', async (_, html) => {
    const checkbox = await mountIn(html);

    expect(nameOf(field(checkbox))).toBe('Remember me');
  });

  it('follows aria-label as it changes, and prefers it to a label', async () => {
    const checkbox = await mountIn('<label>Outer <ls-checkbox></ls-checkbox></label>');

    checkbox.ariaLabel = 'Select';
    await checkbox.updateComplete;
    expect(field(checkbox).getAttribute('aria-label')).toBe('Select');
    expect(field(checkbox).ariaLabelledByElements).toBeNull();

    checkbox.ariaLabel = null;
    await checkbox.updateComplete;
    expect(field(checkbox).ariaLabelledByElements).toEqual([mounted!.querySelector('label')]);
  });

  it('is found on focus, from a label added later', async () => {
    const checkbox = await mountIn('<ls-checkbox id="box"></ls-checkbox>');
    mounted!.insertAdjacentHTML('beforeend', '<label for="box">Late</label>');

    checkbox.focus();

    expect(field(checkbox).ariaLabelledByElements).toEqual([mounted!.querySelector('label')]);
  });
});

describe('a click on its label', () => {
  it.each([
    ['for it', '<label for="box">Remember me</label><ls-checkbox id="box"></ls-checkbox>'],
    ['around it', '<label>Remember me <ls-checkbox></ls-checkbox></label>'],
  ])('%s ticks it once', async (_, html) => {
    const checkbox = await mountIn(html);
    const heard = listen(checkbox);

    await userEvent.click(mounted!.querySelector('label')!, { position: { x: 3, y: 5 } });

    expect(heard).toEqual([{ checked: true, shiftKey: false }]);
    expect(checkbox.checked).toBe(true);
  });

  it('is not followed by another when the box itself is clicked', async () => {
    const checkbox = await mountIn('<label>Remember me <ls-checkbox></ls-checkbox></label>');
    const heard = listen(checkbox);

    await userEvent.click(field(checkbox));

    expect(heard).toHaveLength(1);
  });
});

it('is ticked by click(), and the page hears one click', async () => {
  const checkbox = await mount();
  let clicks = 0;
  checkbox.parentElement!.addEventListener('click', () => (clicks += 1));

  checkbox.click();

  expect(checkbox.checked).toBe(true);
  expect(clicks).toBe(1);
});

describe('in a form', () => {
  const submitted = () => [...new FormData(mounted!.querySelector('form')!)];

  it('is submitted under its name while ticked', async () => {
    const checkbox = await mountIn('<form><ls-checkbox name="remember"></ls-checkbox></form>');
    expect(submitted()).toEqual([]);

    checkbox.checked = true;
    await checkbox.updateComplete;
    expect(submitted()).toEqual([['remember', 'on']]);

    checkbox.value = 'yes';
    await checkbox.updateComplete;
    expect(submitted()).toEqual([['remember', 'yes']]);
  });

  it('goes back to how it started when the form is reset', async () => {
    const checkbox = await mountIn('<form><ls-checkbox name="a" checked></ls-checkbox></form>');
    await userEvent.click(field(checkbox));
    expect(checkbox.checked).toBe(false);

    mounted!.querySelector('form')!.reset();

    expect(checkbox.checked).toBe(true);
  });

  it('is disabled by a fieldset, and enabled with it again', async () => {
    const checkbox = await mountIn(
      '<form><fieldset disabled><ls-checkbox name="a" checked></ls-checkbox></fieldset></form>',
    );
    expect(field(checkbox).disabled).toBe(true);
    expect(submitted()).toEqual([]);
    checkbox.click();
    expect(checkbox.checked).toBe(true);

    mounted!.querySelector('fieldset')!.disabled = false;
    await checkbox.updateComplete;

    expect(field(checkbox).disabled).toBe(false);
  });

  it('can be disabled and enabled by its own property', async () => {
    const checkbox = await mount();
    for (const disabled of [true, false]) {
      checkbox.disabled = disabled;
      await checkbox.updateComplete;
      expect(field(checkbox).disabled).toBe(disabled);
    }
  });
});
