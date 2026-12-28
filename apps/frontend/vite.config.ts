import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Vite dev server + build config (WG-002).
 *
 * `/ws` is proxied to the backend in dev because the browser cannot reach the
 * WebSocket cross-origin otherwise. The target is overridable through the
 * `VITE_WS_PROXY_TARGET` environment variable (never hard-coded as the only
 * path; never a secret). The actual socket handshake is WG-VIEWER/WG-008 scope.
 *
 * `loadEnv` reads Vite-prefixed variables from the process environment and
 * `.env` files at config-evaluation time only — this file reads no secrets and
 * the scaffold ships no `.env`.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const wsTarget = env['VITE_WS_PROXY_TARGET'] || 'http://localhost:3000';

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/ws': {
          target: wsTarget,
          ws: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  };
});
