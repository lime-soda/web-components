import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import './Checkbox.js';
import type { Checkbox, CheckboxChangeDetail } from './Checkbox.js';

let element: Checkbox | undefined;

const mount = async (attributes = ''): Promise<Checkbox> => {
  const host = document.createElement('div');
  host.innerHTML = `<ls-checkbox label="Select" ${attributes}></ls-checkbox>`;
  document.body.append(host);
  element = host.querySelector('ls-checkbox')!;
  await element.updateComplete;
  return element;
};

const field = (checkbox: Checkbox) => checkbox.shadowRoot!.querySelector('input')!;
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
