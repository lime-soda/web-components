import { expect, it } from 'vite-plus/test';
import { Input, defineInput } from '../index.js';

// A file of its own, because a name cannot be taken back out of the registry.
it('registers nothing until it is asked to, and then only once', async () => {
  expect(customElements.get('ls-input')).toBeUndefined();

  await import('../define.js');
  expect(customElements.get('ls-input')).toBe(Input);

  expect(defineInput).not.toThrow();
});
