import { globSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';

const SITE = path.resolve(import.meta.dirname, '../dist');

const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** The address of every page that was built. */
export const addresses = globSync('**/index.html', { cwd: SITE })
  .map((file) => `/${file.slice(0, -'index.html'.length)}`)
  .sort();

export const read = (address: string) => readFile(path.join(SITE, address, 'index.html'), 'utf8');

/** Serves the site as it was built. */
export async function serve(): Promise<{ origin: string; close: () => void }> {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url!, 'http://localhost');
    const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    try {
      const body = await readFile(path.join(SITE, file));
      response.setHeader('content-type', TYPES[path.extname(file)] ?? 'text/plain');
      response.end(body);
    } catch {
      response.statusCode = 404;
      response.end();
    }
  });
  await new Promise<void>((done) => server.listen(0, done));
  const { port } = server.address() as AddressInfo;
  return { origin: `http://localhost:${port}`, close: () => server.close() };
}
