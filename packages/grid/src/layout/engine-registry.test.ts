import { describe, expect, it } from 'vite-plus/test';
import { createLayoutEngine } from './engine-registry.js';

describe('a layout no entry point provided', () => {
  it('names the imports that would provide it', () => {
    // The root entry registers nothing, so recommending it sends the reader
    // round in a circle: they add the import and get the same error.
    expect(() => createLayoutEngine('stack')).toThrow(
      `Layout "stack" is not available. Import '@lime-soda/grid/layouts' for both layouts, ` +
        `or '@lime-soda/grid/stack' for this one alone.`,
    );
  });
});
