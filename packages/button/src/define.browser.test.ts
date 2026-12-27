import { expect, it } from 'vite-plus/test';
import { Button, defineButton } from '../index.js';

// A file of its own, because a name cannot be taken back out of the registry.
it('registers nothing until it is asked to, and then only once', async () => {
  expect(customElements.get('ls-button')).toBeUndefined();

  await import('../define.js');
  expect(customElements.get('ls-button')).toBe(Button);

  expect(defineButton).not.toThrow();
});
