// @wildgrid/contracts — barrel entry.
//
// Scaffold only (WG-002): no schemas yet. WG-003 adds the tick snapshot,
// spectator command, and model response schemas here.
//
// Isomorphism contract (hard constraint): this package must run in Node AND in
// the browser. Do not import `node:*`, `fs`, `path`, or `process`, and do not
// use `__dirname`, `__filename`, or `require(`. `@types/node` is deliberately
// absent from this package so that any Node-only reference fails type-check.

export const CONTRACTS_PACKAGE_NAME = '@wildgrid/contracts';
