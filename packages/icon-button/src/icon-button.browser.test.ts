import '@lime-soda/button/define';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { userEvent } from 'vite-plus/test/browser';
import '../define.js';
import type { IconButton } from './IconButton.js';

let host: HTMLElement | undefined;

const mount = async (html: string): Promise<IconButton> => {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const button = host.querySelector('ls-icon-button')!;
  await button.updateComplete;
  return button;
};

const inner = (button: IconButton) => button.shadowRoot!.querySelector('button')!;

/**
 * What names the button. The elements it points at, or its own `aria-label`.
 *
 * Read here because the test matchers work a name out for themselves, and do not
 * know of `ariaLabelledByElements`.
 */
const nameOf = ({ ariaLabelledByElements, ariaLabel }: Element) =>
  ariaLabelledByElements?.map((element) => element.textContent.trim()).join(' ') ?? ariaLabel;

afterEach(() => {
  host?.remove();
  host = undefined;
  vi.restoreAllMocks();
});

it.each(['', 'disabled'])('has no accessibility violations (%s)', async (attributes) => {
  const button = await mount(
    `<ls-icon-button icon="check" aria-label="Accept" ${attributes}></ls-icon-button>`,
  );

  const results = await axe.run(button, {
    // Contrast depends on the page's theme, which the Storybook check covers.
    rules: { 'color-contrast': { enabled: false } },
  });

  expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

describe('its name', () => {
  it.each([
    ['aria-label', '<ls-icon-button aria-label="Accept"></ls-icon-button>'],
    [
      'aria-labelledby',
      '<span id="name">Accept</span><ls-icon-button aria-labelledby="name"></ls-icon-button>',
    ],
  ])('comes from %s', async (_, html) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const button = await mount(html);

    expect(nameOf(inner(button))).toBe('Accept');
    expect(warn).not.toHaveBeenCalled();
  });

  it('follows aria-label as it changes', async () => {
    const button = await mount('<ls-icon-button aria-label="Expand"></ls-icon-button>');

    button.ariaLabel = 'Collapse';
    await button.updateComplete;

    expect(inner(button).getAttribute('aria-label')).toBe('Collapse');
  });

  it('is asked for when it is missing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const button = await mount('<ls-icon-button icon="check"></ls-icon-button>');

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('aria-label'), button);
  });
});

it('can be focused and pressed, until it is disabled', async () => {
  const button = await mount('<ls-icon-button icon="check" aria-label="Accept"></ls-icon-button>');
  let clicks = 0;
  button.addEventListener('click', () => (clicks += 1));

  button.focus();
  await userEvent.keyboard('{Enter}');
  expect(clicks).toBe(1);

  button.disabled = true;
  await button.updateComplete;
  await userEvent.click(button, { force: true });
  expect(clicks).toBe(1);
});

it.each(['sm', 'md', 'lg'])('is square, and as tall as a text button (%s)', async (size) => {
  for (const variant of ['primary', 'secondary', 'outline', 'ghost']) {
    const button = await mount(
      `<ls-icon-button icon="check" aria-label="Accept" size=${size} variant=${variant}></ls-icon-button>
       <ls-button size=${size} variant=${variant}>Save</ls-button>`,
    );
    const text = host!.querySelector('ls-button')!;
    await text.updateComplete;
    const box = inner(button).getBoundingClientRect();

    expect(box.width).toBeCloseTo(box.height, 1);
    expect(box.height).toBeCloseTo(
      text.shadowRoot!.querySelector('button')!.getBoundingClientRect().height,
      1,
    );
    host!.remove();
  }
});

it('stays square in a row with something taller', async () => {
  const button = await mount(
    `<div style="display: flex; height: 100px">
      <ls-icon-button icon="check" aria-label="Accept"></ls-icon-button>
    </div>`,
  );
  const box = inner(button).getBoundingClientRect();

  expect(box.width).toBeCloseTo(box.height, 1);
});

it('takes its appearance from its tokens', async () => {
  const button = await mount('<ls-icon-button icon="check" aria-label="Accept"></ls-icon-button>');
  button.style.cssText = '--icon-button-size-md-padding: 7px; --icon-button-icon-size: 40px';

  expect(getComputedStyle(inner(button)).padding).toBe('7px');
  expect(button.shadowRoot!.querySelector('svg')!.getBoundingClientRect().width).toBe(40);
});
