import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium } from 'playwright';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

/**
 * The theme's colours, as an application that builds with Vite gets them.
 *
 * Vite rewrites `light-dark()` for older browsers, into something that needs a
 * `color-scheme` in the stylesheet. Without one every colour is both of its values
 * at once, which is none, and nothing in this repository shows it: the tests and
 * Storybook load the stylesheet as it is.
 */
const tokens = fileURLToPath(import.meta.resolve('@lime-soda/tokens/variables.css'));

/** The stylesheet, and the application's own after it, as Vite builds them by default. */
async function built(own = ''): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), 'theme-'));
  try {
    await writeFile(path.join(root, 'own.css'), own);
    await writeFile(
      path.join(root, 'main.js'),
      `import ${JSON.stringify(tokens)};\nimport './own.css';`,
    );
    const result = await build({
      root,
      configFile: false,
      logLevel: 'silent',
      build: { write: false, rollupOptions: { input: path.join(root, 'main.js') } },
    });
    const { output } = (Array.isArray(result) ? result[0] : result) as {
      output: readonly { fileName: string; source?: unknown }[];
    };
    return String(output.find(({ fileName }) => fileName.endsWith('.css'))!.source);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe('the theme in an application built with Vite', () => {
  let browser: Browser;
  beforeAll(async () => {
    browser = await chromium.launch();
  });
  afterAll(() => browser.close());

  async function background(css: string, colorScheme: 'light' | 'dark'): Promise<string> {
    const page = await browser.newPage({ colorScheme });
    await page.setContent(
      `<style>${css}</style><p style="background: var(--ls-color-background-default)"></p>`,
    );
    const colour = await page.evaluate(
      () => getComputedStyle(document.querySelector('p')!).backgroundColor,
    );
    await page.close();
    return colour;
  }

  const WHITE = 'rgb(255, 255, 255)';

  it('is light when the application says nothing, whatever the reader prefers', async () => {
    const css = await built();
    expect(await background(css, 'light')).toBe(WHITE);
    expect(await background(css, 'dark')).toBe(WHITE);
  });

  it('follows the reader when the application allows both', async () => {
    const css = await built(':root { color-scheme: light dark }');
    expect(await background(css, 'light')).toBe(WHITE);
    const dark = await background(css, 'dark');
    expect(dark).not.toBe(WHITE);
    expect(dark).not.toBe('rgba(0, 0, 0, 0)');
  });
});
