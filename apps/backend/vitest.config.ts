import { defineConfig } from 'vitest/config';

// One runner, one config style across both apps (Story Architecture SD-3 / Test Design §Tooling).
// Environment is `node`: the backend has no DOM surface.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    reporters: ['default'],
  },
});
