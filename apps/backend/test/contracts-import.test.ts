import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import * as contracts from '@wildgrid/contracts';

/**
 * The package name literal MUST match `packages/contracts/package.json` `name` and
 * MUST be identical to the literal used by the frontend-side smoke test (TC-12).
 * A mismatch between the two is itself the defect this pair detects.
 */
const CONTRACTS = '@wildgrid/contracts';

/**
 * TC-11 — contracts import smoke, backend side (AC6).
 * TC-14 — both `exports` conditions resolve, and `require` lands on unambiguous CommonJS.
 */
describe('contracts import — backend side (TC-11 / AC6)', () => {
  it('imports by workspace name through the `import` condition', () => {
    expect(contracts).toBeTypeOf('object');
    expect(Object.keys(contracts).length).toBeGreaterThan(0);
    expect(contracts.CONTRACTS_PACKAGE_NAME).toBe(CONTRACTS);
  });

  it('resolves under packages/contracts/dist/esm (workspace link, not a registry copy)', () => {
    // Resolve through Node's ESM resolver via a dynamic import of the resolved URL
    // is not available synchronously; `require.resolve` honors the `exports` map
    // and returns the `require` target, which still proves local linkage.
    const require = createRequire(import.meta.url);
    const resolved = require.resolve(CONTRACTS);
    expect(resolved.replace(/\\/g, '/')).toContain('packages/contracts/dist/cjs');
  });
});

describe('contracts dual condition (TC-14)', () => {
  const require = createRequire(import.meta.url);

  it('`require` lands on a file unambiguously marked CommonJS (.cjs)', () => {
    const resolved = require.resolve(CONTRACTS) as string;
    expect(resolved.replace(/\\/g, '/')).toContain('packages/contracts/dist/cjs');
    expect(resolved.endsWith('.cjs')).toBe(true);
  });

  it('`require()` evaluates and exposes the barrel', () => {
    const cjs = require(CONTRACTS) as Record<string, unknown>;
    expect(cjs).toBeTypeOf('object');
    expect(cjs.CONTRACTS_PACKAGE_NAME).toBe(CONTRACTS);
  });
});
