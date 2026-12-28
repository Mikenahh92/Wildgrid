# Wildgrid

Browser-based, tick-based creature simulation. The Node backend owns the tick
simulation and model-driven creature thinking; browsers connect as live viewers.

## Repository layout

npm-workspaces monorepo with exactly three workspaces:

| Workspace | Path | Role |
| --- | --- | --- |
| `@wildgrid/contracts` | `packages/contracts` | Shared Zod contracts consumed by both apps (isomorphic: Node + browser). |
| `@wildgrid/backend` | `apps/backend` | Node 22 + Express backend. Owns the simulation. |
| `@wildgrid/frontend` | `apps/frontend` | React 18 + Vite browser viewer. |

There is no fourth workspace. Cross-app types and runtime validation flow
through `packages/contracts`; the two apps never import each other.

## Toolchain

- Node.js `22` (see `.nvmrc`; `engines.node` is pinned in every `package.json`)
- npm (workspaces)
- TypeScript (strict; one shared `tsconfig.base.json`, module settings per package)
- Vitest in both apps

## Commands (run from the repository root)

```bash
npm install      # links the three workspaces
npm run build    # contracts -> backend -> frontend, in dependency order
npm test         # backend suite, then frontend suite; single exit code
npm run start    # boots the backend (WG-002 smoke: boot, log, exit cleanly)
```

Per-workspace scripts (`npm run dev --workspace apps/frontend`, etc.) are also
available. The frontend dev server proxies `/ws` to the backend; the target can
be overridden with the `VITE_WS_PROXY_TARGET` environment variable.

## Status

WG-FOUNDATION / PS-1 — monorepo scaffold. Schemas (WG-003), Docker (WG-004),
health/static serving (WG-004) and the `/ws` upgrade handler (WG-008) land in
later stories inside this layout.
