/**
 * Composition root for the Wildgrid backend (WG-002 smoke behaviour).
 *
 * WG-002 scope: boot the exported app, log a line, and exit cleanly. No
 * simulation, no WebSocket handler, no routes beyond the factory defaults.
 * `process.env` is read *inside* `main()` only — never at module scope — so
 * `server.ts` stays importable without side effects for tests and later stories.
 */
import { createApp, createServer } from './server.js';

async function main(): Promise<void> {
  const app = createApp();
  const { address, close } = await createServer(app, { port: readPort() });

  // WG-002 smoke behaviour: boot, log, exit cleanly. The listener is closed on
  // the next tick so this process never becomes a long-running server yet.
  console.log(`[wildgrid-backend] booted on http://${address.host}:${address.port} (WG-002 smoke boot)`);
  await close();
}

function readPort(): number | undefined {
  const raw = process.env['PORT'];
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65_535) {
    throw new Error(`Invalid PORT "${raw}": expected an integer in 1..65535`);
  }
  return parsed;
}

main()
  .then(() => {
    console.log('[wildgrid-backend] shut down cleanly');
    process.exit(0);
  })
  .catch((err: unknown) => {
    console.error('[wildgrid-backend] boot failed', err);
    process.exit(1);
  });
