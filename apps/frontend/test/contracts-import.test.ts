import { describe, expect, it } from 'vitest';
import * as contracts from '@wildgrid/contracts';

/**
 * The package name literal MUST match `packages/contracts/package.json` `name` and
 * MUST be identical to the literal used by the backend-side smoke test (TC-11).
 */
const CONTRACTS = '@wildgrid/contracts';

/**
 * TC-12 — contracts import smoke, frontend side (AC6).
 *
 * This is the only case that catches an `exports` map that satisfies Node but
 * breaks Vite's resolver (R-TECH-1). TC-11 passing while this fails is the
 * definitive signature of that defect.
 */
describe('contracts import — frontend side (TC-12 / AC6)', () => {
  it('imports by workspace name through the Vite resolver', () => {
    expect(contracts).toBeTypeOf('object');
    expect(Object.keys(contracts).length).toBeGreaterThan(0);
    expect(contracts.CONTRACTS_PACKAGE_NAME).toBe(CONTRACTS);
  });
});
