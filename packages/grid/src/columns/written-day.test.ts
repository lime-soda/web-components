import { afterEach, beforeEach, expect, it } from 'vite-plus/test';
import { asDate } from './resolve-columns.js';

let zone: string | undefined;

beforeEach(() => {
  zone = process.env['TZ'];
  // Behind UTC, where midnight there is still the day before here.
  process.env['TZ'] = 'America/New_York';
});

afterEach(() => {
  if (zone === undefined) delete process.env['TZ'];
  else process.env['TZ'] = zone;
});

it('reads a written day as that day, wherever it is read', () => {
  const date = asDate('2026-03-05')!;

  expect(date.getTimezoneOffset()).toBe(300);
  expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 2, 5]);
});

it('leaves a time with its own zone alone', () => {
  expect(asDate('2026-03-05T12:00:00Z')!.getTime()).toBe(Date.UTC(2026, 2, 5, 12));
});
