// Emits the CommonJS build with `.cjs` extensions.
//
// Why: `packages/contracts` is `"type": "module"`, so a `.js` file inside it is
// interpreted as ESM by Node. The CJS output must therefore carry the `.cjs`
// extension — otherwise `require('@wildgrid/contracts')` throws ERR_REQUIRE_ESM.
// `tsc` has no option to emit `.cjs` natively, so the extension is fixed here.
//
// This is NOT the single-`tsc`-for-both-conditions shortcut the architecture
// forbids: the ESM and CJS builds are still two independent `tsc` invocations
// into two separate directories (tsconfig.json -> dist/esm, tsconfig.cjs.json
// -> dist/cjs). Only the extension of the already-CommonJS output is renamed.
const { execFileSync } = require('node:child_process');
const { readdirSync, renameSync, rmSync, statSync } = require('node:fs');
const { join } = require('node:path');

const outDir = join(process.cwd(), 'dist', 'cjs');
const tsc = require.resolve('typescript/bin/tsc');

rmSync(outDir, { recursive: true, force: true });
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.cjs.json'], { stdio: 'inherit' });
renameJsToCjs(outDir);

function renameJsToCjs(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      renameJsToCjs(full);
    } else if (entry.endsWith('.js')) {
      renameSync(full, full.slice(0, -3) + '.cjs');
    }
  }
}
