import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { expect, it } from 'vite-plus/test';

/**
 * The server as a client meets it: a process, and what it writes to stdout.
 *
 * Over stdio, stdout is the protocol. Anything else printed there is a line the
 * client has to parse and cannot, so a friendly startup banner is a defect that
 * no test calling the tools directly would ever notice.
 */

const PACKAGE = join(import.meta.dirname, '..');

const REQUESTS = [
  {
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '0.0.0' },
    },
  },
  { method: 'notifications/initialized' },
  { id: 2, method: 'tools/list' },
  { id: 3, method: 'tools/call', params: { name: 'list-token-categories', arguments: {} } },
];

/** Sends every request, and resolves with stdout once `lastId` is answered. */
function converse(lastId: number): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const server = spawn(process.execPath, ['--import', 'tsx', 'index.ts'], {
      cwd: PACKAGE,
      // The debug path prints as well, and is the one someone turns on when the
      // server is already misbehaving.
      env: { ...process.env, DEBUG_TOKENS: 'true' },
      stdio: ['pipe', 'pipe', 'ignore'],
    });

    let output = '';
    server.on('error', reject);
    server.on('exit', () => reject(new Error(`The server exited early. stdout: ${output}`)));
    server.stdout.setEncoding('utf8');
    server.stdout.on('data', (chunk: string) => {
      output += chunk;
      if (!output.includes(`"id":${lastId}`) || !output.endsWith('\n')) return;
      server.removeAllListeners('exit');
      server.kill();
      resolve(output.trimEnd().split('\n'));
    });

    for (const request of REQUESTS) {
      server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...request })}\n`);
    }
  });
}

it('writes nothing but protocol messages to stdout', async () => {
  const lines = await converse(3);

  const stray = lines.filter((line) => !line.startsWith('{"'));
  expect(stray, 'stdout carried something that is not a message').toEqual([]);

  const messages = lines.map((line) => JSON.parse(line) as { id: number; result?: unknown });
  expect(new Set(messages.map((message) => message.id))).toEqual(new Set([1, 2, 3]));
  expect(messages.every((message) => message.result !== undefined)).toBe(true);
}, 20_000);
