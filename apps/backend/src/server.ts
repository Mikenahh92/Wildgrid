/**
 * Composition seam for the Wildgrid backend (WG-002).
 *
 * This module is a *factory*, not a bootstrap: importing it opens no listener,
 * binds no port, and reads no `process.env`. WG-004 adds `/health` and static
 * serving inside `createApp()`; WG-008 attaches the `/ws` `upgrade` handler to
 * the `http.Server` returned by `createServer()`. Neither story should need to
 * rewrite this bootstrap.
 */
import { createServer as createHttpServer, type Server as HttpServer } from 'node:http';
import express, { type Express } from 'express';

export interface CreateServerOptions {
  /** TCP port to bind. Omit to bind an ephemeral port (OS-assigned). */
  readonly port?: number;
  /** Host to bind. Defaults to all interfaces (`::` / `0.0.0.0`). */
  readonly host?: string;
}

export interface RunningServer {
  /** The underlying `http.Server`. WG-008 attaches the WebSocket `upgrade` handler here. */
  readonly server: HttpServer;
  /** Address the server bound to, resolved after `listen()`. */
  readonly address: { readonly port: number; readonly host: string };
  /** Closes the server and resolves once all connections are drained. */
  readonly close: () => Promise<void>;
}

/** Builds a configured Express app without starting it. Pure: no side effects. */
export function createApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  // Routes are added by later stories: `/health` and static serving (WG-004),
  // the `/ws` upgrade handler (WG-008) attaches to the `http.Server`, not here.
  return app;
}

/**
 * Creates an `http.Server` for the given app and starts listening.
 * Resolves with the server, its bound address, and a `close()` that drains connections.
 */
export async function createServer(
  app: Express,
  options: CreateServerOptions = {},
): Promise<RunningServer> {
  const server: HttpServer = createHttpServer(app);
  const { port, host } = options;

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port ?? 0, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const resolved: { port: number; host: string } =
    address && typeof address === 'object'
      ? { port: address.port, host: address.address }
      : { port: 0, host: '' };

  return {
    server,
    address: resolved,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
