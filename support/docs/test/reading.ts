import { createRequire } from 'node:module';
import type { Browser, BrowserType, Page } from 'playwright';
import { afterAll, beforeAll, expect, it } from 'vite-plus/test';
import { addresses, serve } from './site.ts';

const axe = createRequire(import.meta.url).resolve('axe-core');

/** What a reader does with the site. Each browser has a file, so that they run side by side. */
export function readingIn(type: BrowserType): void {
  let site: Awaited<ReturnType<typeof serve>>;
  let browser: Browser;
  beforeAll(async () => {
    [site, browser] = await Promise.all([serve(), type.launch()]);
  });
  afterAll(async () => {
    await browser.close();
    site.close();
  });

  /** Opens a page, and keeps what goes wrong on it. */
  async function open(
    address: string,
    options: Parameters<Browser['newPage']>[0] = {},
  ): Promise<{ page: Page; errors: string[] }> {
    const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(site.origin + address);
    return { page, errors };
  }

  const ready = (page: Page) =>
    page.waitForFunction(() =>
      [...document.querySelectorAll('*')]
        .filter(({ localName }) => localName.includes('-'))
        .every((element) => element.matches(':defined')),
    );

  it.each(addresses)('%s works, and axe finds nothing wrong', async (address) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      const { page, errors } = await open(address, { colorScheme });
      await ready(page);
      await page.addScriptTag({ path: axe });
      const violations = await page.evaluate(async () => {
        const { axe: run } = window as unknown as {
          axe: {
            run(): Promise<{
              violations: { id: string; nodes: { target: unknown; failureSummary?: string }[] }[];
            }>;
          };
        };
        const found = await run.run();
        return found.violations.map(
          ({ id, nodes }) =>
            `${id}: ${nodes
              .slice(0, 3)
              .map(({ target, failureSummary }) => `${JSON.stringify(target)} ${failureSummary}`)
              .join('; ')}`,
        );
      });
      expect({ colorScheme, violations }).toEqual({ colorScheme, violations: [] });
      expect(errors).toEqual([]);
      await page.close();
    }
  });

  it('shows the components with no script', async () => {
    const { page } = await open('/components/button/', { javaScriptEnabled: false });
    const box = await page.locator('.specimen .light ls-button').first().boundingBox();
    expect(box!.height).toBeGreaterThan(10);
    await page.close();
  });

  it('takes over what the server drew, without drawing it again', async () => {
    const { page } = await open('/components/button/');
    await ready(page);
    const buttons = await page
      .locator('.specimen .light ls-button')
      .first()
      .evaluate((button) => button.shadowRoot!.querySelectorAll('button').length);
    expect(buttons).toBe(1);
    await page.close();
  });

  it('says what a form would send, and stays on the page', async () => {
    const { page } = await open('/components/button/');
    await ready(page);
    const example = page.locator('docs-example', { has: page.locator('form') });
    await example.locator('input').fill('24');
    await example.getByRole('button', { name: 'Sell' }).click();
    await expect
      .poll(() => example.locator('output').textContent())
      .toBe('Sent size: 24, side: sell');
    expect(new URL(page.url()).pathname).toBe('/components/button/');
    await page.close();
  });

  it('switches between light and dark, and remembers', async () => {
    const { page } = await open('/tokens/', { colorScheme: 'light' });
    await ready(page);
    const scheme = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
    expect(await scheme()).toBe('light dark');
    await page.getByRole('button', { name: 'Switch to dark' }).click();
    await expect.poll(scheme).toBe('dark');
    await page.reload();
    expect(await scheme()).toBe('dark');
    await page.getByRole('button', { name: 'Switch to light' }).click();
    await expect.poll(scheme).toBe('light dark');
    await page.close();
  });

  it('shows a part of a page in the other mode', async () => {
    const { page } = await open('/components/button/', { colorScheme: 'light' });
    const background = (part: string) =>
      page.locator(part).evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(await background('.specimen .light')).toBe('rgb(255, 255, 255)');
    expect(await background('.specimen .dark')).toBe('rgb(12, 19, 10)');
    await page.close();
  });

  it('has a theme of its own, except where it shows what the tokens are', async () => {
    const primary = async (address: string) => {
      const { page } = await open(address, { colorScheme: 'light' });
      const color = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('i'));
        probe.style.background = 'var(--ls-color-background-primary)';
        return getComputedStyle(probe).backgroundColor;
      });
      await page.close();
      return color;
    };
    expect(await primary('/components/button/')).toBe('rgb(47, 122, 63)');
    expect(await primary('/tokens/')).not.toBe('rgb(47, 122, 63)');
  });

  it('runs the exchange, and filters it', async () => {
    const { page } = await open('/grid/filtering/');
    const rows = page.locator('ls-grid [role="row"]');
    await expect.poll(() => rows.count()).toBeGreaterThan(5);
    await page.getByRole('searchbox', { name: 'Filter drinks' }).fill('no such drink');
    await expect.poll(() => page.getByText('No rows to show').isVisible()).toBe(true);
    await page.close();
  });

  it('has every feature in the grid on the first page, and one that is not built in', async () => {
    const { page, errors } = await open('/');
    const exchange = page.locator('docs-exchange');
    await expect
      .poll(() => exchange.getByRole('img', { name: 'Bestseller' }).count())
      .toBeGreaterThan(0);

    // The heading of a kind stands for every drink of it.
    await exchange.getByRole('row', { name: /Colas/ }).first().getByRole('checkbox').click();
    await exchange.getByText('20 selected').waitFor();

    const last = exchange.getByRole('columnheader', { name: 'Last' }).first();
    await last.click();
    await expect.poll(() => last.getAttribute('aria-sort')).toBe('ascending');

    await exchange.getByRole('searchbox', { name: 'Filter drinks' }).fill('otter');
    await expect.poll(() => exchange.getByText(/Dizzy Goose/).count()).toBe(0);
    expect(await exchange.getByText(/Fizzy Otter/).count()).toBeGreaterThan(5);
    expect(errors).toEqual([]);
    await page.close();
  });

  it('only ever sells more cans, and flashes in the colours of the theme', async () => {
    const { page } = await open('/', { reducedMotion: 'no-preference', colorScheme: 'light' });
    const exchange = page.locator('docs-exchange');
    await exchange.getByRole('button', { name: 'Close the market' }).waitFor();
    const sold = () =>
      exchange
        .locator('docs-volume')
        .evaluateAll((cells) =>
          cells.map((cell) => Number(cell.shadowRoot!.textContent!.replaceAll(/\D/g, ''))),
        );
    await expect.poll(async () => (await sold()).length).toBeGreaterThan(20);
    let before = await sold();
    const first = before;
    for (let look = 0; look < 8; look += 1) {
      await page.waitForTimeout(300);
      const after = await sold();
      expect(after.every((cans, index) => cans >= before[index]!)).toBe(true);
      before = after;
    }
    expect(before).not.toEqual(first);

    const up = await exchange
      .locator('ls-grid')
      .evaluate((grid) => getComputedStyle(grid).getPropertyValue('--grid-flash-up'));
    expect(up).toMatch(/#b4ec66|180, 236, 102/);
    await page.close();
  });

  it('shows the components in the flavour picked, with the CSS for it', async () => {
    const { page } = await open('/', { colorScheme: 'light' });
    await ready(page);
    const button = page.locator('.order ls-button button');
    const background = () => button.evaluate((each) => getComputedStyle(each).backgroundColor);
    expect(await background()).toBe('rgb(194, 36, 108)');
    await page.getByRole('radio', { name: 'Grape' }).check();
    await expect.poll(background).toBe('rgb(107, 63, 160)');
    expect(await page.locator('[data-flavour]:visible').textContent()).toContain('#6b3fa0');
    await page.close();
  });

  it('fits the first page on a small screen', async () => {
    const { page } = await open('/', { viewport: { width: 390, height: 800 } });
    await ready(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await page.close();
  });

  it('opens the market unless the reader has asked for less movement', async () => {
    for (const [reducedMotion, label] of [
      ['no-preference', 'Close the market'],
      ['reduce', 'Open the market'],
    ] as const) {
      const { page } = await open('/grid/cell-flash/', { reducedMotion });
      await page.getByRole('button', { name: label }).waitFor();
      await page.close();
    }
  });

  it('has the list of pages behind a button on a small screen, and no sideways scroll', async () => {
    const { page } = await open('/components/input/', { viewport: { width: 390, height: 800 } });
    await ready(page);
    const nav = page.getByRole('navigation', { name: 'Site' });
    expect(await nav.isVisible()).toBe(false);
    await page.getByRole('button', { name: 'Menu' }).click();
    expect(await nav.isVisible()).toBe(true);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    await page.close();
  });
}
