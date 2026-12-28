import type { JSX } from 'react';
import { CONTRACTS_PACKAGE_NAME } from '@wildgrid/contracts';

/**
 * Placeholder shell (WG-002). The arena canvas, tick stream, and spectator
 * controls land in WG-VIEWER; this only proves the React root mounts.
 *
 * `@wildgrid/contracts` is imported here on purpose: the frontend's Vite *build*
 * resolving the package through the `exports` map is the runtime half of the
 * isomorphism proof (Story Architecture SD-7, enforcement point 3). Without a
 * real import in `src/`, the browser bundle path is never exercised and an
 * exports-map defect that satisfies Node but breaks Vite would go undetected
 * until WG-VIEWER. No schema is consumed yet — WG-003 adds those.
 */
export function App(): JSX.Element {
  return (
    <main>
      <h1>Wildgrid</h1>
      <p>Viewer scaffold ready. Arena arrives in a later story.</p>
      <p data-contracts={CONTRACTS_PACKAGE_NAME}>Shared contracts linked.</p>
    </main>
  );
}
