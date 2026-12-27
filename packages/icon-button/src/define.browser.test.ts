import { expect, it } from 'vite-plus/test';
import { IconButton, defineIconButton } from '../index.js';

// A file of its own, because a name cannot be taken back out of the registry.
it('registers nothing until it is asked to, and then only once', async () => {
  expect(customElements.get('ls-icon-button')).toBeUndefined();

  await import('../define.js');
  expect(customElements.get('ls-icon-button')).toBe(IconButton);

  expect(defineIconButton).not.toThrow();
});
