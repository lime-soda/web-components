import { standardDecorators } from '@lime-soda/build/standard-decorators';
import type { StorybookConfig } from '@storybook/web-components-vite';

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.ts'],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
  ],
  framework: {
    name: '@storybook/web-components-vite',
    // The one at the root configures lint and formatting, not a build.
    options: { builder: { viteConfigPath: null } },
  },
  // The controls are described by hand, in the stories.
  features: { docgenServer: false },
  viteFinal: (config) => {
    // Resolve workspace packages through their `development` condition, which
    // points at source, so a change in a package shows up here without a build
    // step.
    config.resolve = {
      ...config.resolve,
      conditions: ['development', 'browser', 'import', 'module', 'default'],
    };
    // Browsers with `light-dark()`. For older ones Vite rewrites it, into something
    // that follows a `color-scheme` on `:root` and on no other element.
    config.build = {
      ...config.build,
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    };
    config.plugins = [...(config.plugins ?? []), standardDecorators()];
    return config;
  },
};

export default config;
