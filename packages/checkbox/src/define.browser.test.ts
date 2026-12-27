import { expect, it } from 'vite-plus/test';
import { Checkbox, defineCheckbox } from '../index.js';

// A file of its own, because a name cannot be taken back out of the registry.
it('registers nothing until it is asked to, and then only once', async () => {
  expect(customElements.get('ls-checkbox')).toBeUndefined();

  await import('../define.js');
  expect(customElements.get('ls-checkbox')).toBe(Checkbox);

  expect(defineCheckbox).not.toThrow();
});
