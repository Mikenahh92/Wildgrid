import { afterAll, describe, expect, it } from 'vitest';
import { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp, createServer } from '../src/server.js';

describe('createApp (TC-07)', () => {
  it('is a function and returns an Express application', () => {
    expect(typeof createApp).toBe('function');
    const app = createApp();
    // An Express app is a callable that also exposes the router/HTTP surface.
    expect(typeof app).toBe('function');
    for (const method of ['listen', 'use', 'get', 'post'] as const) {
      expect(typeof app[method], `app.${method}`).toBe('function');
    }
  });

  it('is a pure factory: calling it twice opens no listener and binds no port', () => {
    const before = countServerHandles();
    createApp();
    createApp();
    expect(countServerHandles()).toBe(before);
  });
});

describe('createServer (TC-07)', () => {
  let running: Awaited<ReturnType<typeof createServer>> | undefined;

  afterAll(async () => {
    await running?.close();
  });

  it('returns { server, address, close } with the underlying http.Server', async () => {
    const app = createApp();
    running = await createServer(app, { port: 0 });
    expect(running.server).toBeInstanceOf(Server);
    expect(typeof running.close).toBe('function');
    expect(running.address.port).toBeGreaterThan(0);
    expect((running.server.address() as AddressInfo).port).toBe(running.address.port);
  });

  it('close() drains the server and releases the port', async () => {
    const app = createApp();
    const { server, close } = await createServer(app, { port: 0 });
    expect(server.listening).toBe(true);
    await close();
    expect(server.listening).toBe(false);
  });
});

/** Counts `http.Server` handles currently held by this process (listen handles). */
function countServerHandles(): number {
  const handles = (process as unknown as { _getActiveHandles(): unknown[] })._getActiveHandles();
  return handles.filter((h) => h instanceof Server).length;
}
