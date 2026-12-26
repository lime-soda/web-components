import axe from 'axe-core';
import { svg } from 'lit';
import { afterEach, expect, it } from 'vite-plus/test';
import './Icon.js';
import type { Icon } from './Icon.js';
import { registerIcons } from './icons.js';

let host: HTMLElement | undefined;

const mount = async (html: string): Promise<Icon> => {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const icon = host.querySelector('ls-icon')!;
  await icon.updateComplete;
  return icon;
};

const drawn = (icon: Icon) => icon.shadowRoot!.querySelector('svg');

afterEach(() => {
  host?.remove();
  host = undefined;
});

it.each(['arrow-down', 'arrow-up', 'check', 'chevron-right', 'minus'])('draws %s', async (name) => {
  const icon = await mount(`<ls-icon name="${name}"></ls-icon>`);

  expect(drawn(icon)!.querySelector('path')!.getTotalLength()).toBeGreaterThan(0);
});

it('is hidden from assistive technology until it has a label', async () => {
  const icon = await mount('<ls-icon name="check"></ls-icon>');
  expect(drawn(icon)!.getAttribute('aria-hidden')).toBe('true');

  icon.label = 'Done';
  await icon.updateComplete;

  expect(drawn(icon)!.hasAttribute('aria-hidden')).toBe(false);
  expect(drawn(icon)!.getAttribute('role')).toBe('img');
  const results = await axe.run(icon, { rules: { 'color-contrast': { enabled: false } } });
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

it('takes its size from its token and its colour from the text around it', async () => {
  const icon = await mount(
    '<p style="color: rgb(1, 2, 3)"><ls-icon name="check" style="--icon-size: 40px"></ls-icon></p>',
  );

  expect(icon.getBoundingClientRect().width).toBe(40);
  expect(getComputedStyle(drawn(icon)!).stroke).toBe('rgb(1, 2, 3)');
});

it('draws an icon an application adds, and nothing for a name it does not know', async () => {
  registerIcons({ dot: svg`<circle cx="8" cy="8" r="3" />` });

  expect(
    drawn(await mount('<ls-icon name="dot"></ls-icon>'))!.querySelector('circle'),
  ).not.toBeNull();
  host!.remove();
  expect(drawn(await mount('<ls-icon name="nope"></ls-icon>'))).toBeNull();
});
