import { vitestConfig } from '@gdkriti/config/vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default mergeConfig(
  vitestConfig,
  defineConfig({
    test: {
      // No DOM needed here: we test pure data and generated text.
      environment: 'node',
      include: ['test/**/*.test.ts'],
    },
  }),
);
