import { defineConfig } from 'vitest/config';

// One runner, one config style across both apps (Story Architecture / Test Design §Tooling).
// `environment: 'node'` — the frontend suite is an import-smoke test with no DOM surface.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    reporters: ['default'],
  },
});
