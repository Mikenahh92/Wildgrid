import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * L0 static assertions over the repository tree (Test Design TC-04a, TC-06a,
 * TC-13, TC-16, TC-17, TC-18, TC-22). These are real tests: a regression in the
 * scaffold fails `npm test`.
 *
 * The root is a private orchestration surface with no source of its own, so these
 * structural checks live in the backend suite and read the tree with `node:fs`.
 */

// ESM-safe `__dirname`: apps/backend/test -> repo root.
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..', '..', '..');

type Json = Record<string, unknown>;

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, 'utf8')) as Json;
}

function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

function walk(dir: string, filter: (p: string) => boolean, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, filter, out);
    else if (filter(full)) out.push(full);
  }
  return out;
}

const rel = (p: string) => relative(REPO_ROOT, p).replace(/\\/g, '/');

/** Strrips `//` and `/* *\/` comments so static scans match code, not prose. */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('root build/test scripts (TC-04a, TC-06a)', () => {
  const root = readJson(join(REPO_ROOT, 'package.json'));
  const scripts = root['scripts'] as Json;

  it('build names the workspaces in dependency order and never delegates to --workspaces/--parallel', () => {
    const build = scripts['build'] as string;
    expect(build).not.toMatch(/--workspaces|-ws\b|--parallel/);
    const contracts = build.indexOf('packages/contracts');
    const backend = build.indexOf('apps/backend');
    const frontend = build.indexOf('apps/frontend');
    expect(contracts).toBeGreaterThanOrEqual(0);
    expect(backend).toBeGreaterThan(contracts);
    expect(frontend).toBeGreaterThan(backend);
    expect(build).toContain('&&');
  });

  it('test chains both app suites behind one exit code with no --parallel/--if-present', () => {
    const test = scripts['test'] as string;
    expect(test).not.toMatch(/--workspaces|-ws\b|--parallel|--if-present/);
    expect(test).toContain('apps/backend');
    expect(test).toContain('apps/frontend');
    expect(test).toContain('&&');
  });

  it('root package.json is private and declares exactly the two workspace globs', () => {
    expect(root['private']).toBe(true);
    expect(root['workspaces']).toEqual(['apps/*', 'packages/*']);
  });
});

describe('version pins are exact (TC-13 / AC7)', () => {
  const manifests = [
    'package.json',
    'apps/backend/package.json',
    'apps/frontend/package.json',
    'packages/contracts/package.json',
  ];

  it('.nvmrc exists and is exactly "22"', () => {
    expect(readText(join(REPO_ROOT, '.nvmrc')).trim()).toBe('22');
  });

  it.each(manifests)('%s pins engines.node to exactly "22"', (manifest) => {
    const pkg = readJson(join(REPO_ROOT, manifest));
    expect(pkg['engines']).toEqual({ node: '22' });
  });

  it('openai is an exact dependency pin in apps/backend (no range prefix)', () => {
    const pkg = readJson(join(REPO_ROOT, 'apps/backend/package.json'));
    const deps = pkg['dependencies'] as Json;
    const version = deps['openai'] as string;
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(version).not.toMatch(/^(\^|~|>=|<|>|\*|latest|workspace:)/);
  });

  it('package-lock.json records the same openai version as the manifest', () => {
    const manifest = readJson(join(REPO_ROOT, 'apps/backend/package.json'));
    const expected = (manifest['dependencies'] as Json)['openai'] as string;
    const lock = readJson(join(REPO_ROOT, 'package-lock.json'));
    const entry = (lock['packages'] as Record<string, Json>)['apps/backend'];
    expect(entry?.['dependencies'] as Json | undefined).toHaveProperty('openai', expected);
  });
});

describe('contracts isomorphism (TC-16)', () => {
  const srcDir = join(REPO_ROOT, 'packages/contracts/src');

  it('contains no Node-only API usage in src/', () => {
    const files = walk(srcDir, (p) => p.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    const forbidden = [/node:/, /from\s+['"]fs['"]/, /from\s+['"]path['"]/, /process\./, /__dirname/, /__filename/, /\brequire\(/];
    for (const file of files) {
      const text = stripComments(readText(file));
      for (const pattern of forbidden) {
        expect(text, `${rel(file)} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('does not depend on @types/node', () => {
    const pkg = readJson(join(REPO_ROOT, 'packages/contracts/package.json'));
    const dev = (pkg['devDependencies'] ?? {}) as Json;
    const deps = (pkg['dependencies'] ?? {}) as Json;
    expect(dev).not.toHaveProperty('@types/node');
    expect(deps).not.toHaveProperty('@types/node');
  });

  it('zod is the only runtime dependency', () => {
    const pkg = readJson(join(REPO_ROOT, 'packages/contracts/package.json'));
    expect(Object.keys((pkg['dependencies'] ?? {}) as Json)).toEqual(['zod']);
  });

  it('exports map lists types first, then import and require, plus ./package.json', () => {
    const pkg = readJson(join(REPO_ROOT, 'packages/contracts/package.json'));
    const exp = pkg['exports'] as Record<string, Json>;
    const main = exp['.'] as Json;
    expect(Object.keys(main)[0]).toBe('types');
    expect(main['import']).toBe('./dist/esm/index.js');
    expect(main['require']).toBe('./dist/cjs/index.cjs');
    expect(exp['./package.json']).toBe('./package.json');
  });
});

describe('workspace naming (TC-11 / TC-12 pairing)', () => {
  // The architecture makes the import literal binding: the backend and frontend
  // smoke tests must import `packages/contracts` by its declared `name`. An
  // `npm:` alias (npm's silent repair of a misnamed workspace) keeps the import
  // *resolving* while masking the mismatch, so the name itself must be asserted.
  const importSmokeTests = [
    'apps/backend/test/contracts-import.test.ts',
    'apps/frontend/test/contracts-import.test.ts',
  ];

  it.each(importSmokeTests)('%s imports contracts by the package\'s declared name', (testFile) => {
    const pkg = readJson(join(REPO_ROOT, 'packages/contracts/package.json'));
    const declaredName = pkg['name'] as string;
    const text = readText(join(REPO_ROOT, testFile));
    const literal = /const CONTRACTS = ['"]([^'"]+)['"]/.exec(text)?.[1];
    expect(literal, `${testFile} must declare a CONTRACTS literal`).toBeDefined();
    expect(literal, `${testFile} imports by the declared package name`).toBe(declaredName);
  });
});

describe('boundary rules (TC-17)', () => {
  it('apps never import each other', () => {
    const backendPkg = readJson(join(REPO_ROOT, 'apps/backend/package.json'));
    const frontendPkg = readJson(join(REPO_ROOT, 'apps/frontend/package.json'));
    const backendName = backendPkg['name'] as string;
    const frontendName = frontendPkg['name'] as string;

    for (const file of walk(join(REPO_ROOT, 'apps/frontend/src'), (p) => /\.(ts|tsx)$/.test(p))) {
      const text = readText(file);
      expect(text, rel(file)).not.toContain(backendName);
      expect(text, rel(file)).not.toMatch(/apps\/backend/);
    }
    for (const file of walk(join(REPO_ROOT, 'apps/backend/src'), (p) => p.endsWith('.ts'))) {
      const text = readText(file);
      expect(text, rel(file)).not.toContain(frontendName);
      expect(text, rel(file)).not.toMatch(/apps\/frontend/);
    }
  });

  it('no app declares a database or broker driver', () => {
    const forbidden = /^(pg|mysql2?|mongodb|mongoose|redis|ioredis|amqplib|kafkajs|bullmq|better-sqlite3|drizzle-orm|prisma|@prisma\/client)$/;
    for (const manifest of ['apps/backend/package.json', 'apps/frontend/package.json']) {
      const pkg = readJson(join(REPO_ROOT, manifest));
      const deps = Object.keys({ ...((pkg['dependencies'] ?? {}) as Json), ...((pkg['devDependencies'] ?? {}) as Json) });
      for (const dep of deps) expect(dep, `${manifest} depends on ${dep}`).not.toMatch(forbidden);
    }
  });
});

describe('env hygiene (TC-18)', () => {
  const ENV_NAMES = ['OPENAI_API_KEY', 'OPENAI_BASE_URL', 'OPENAI_MODEL'];

  it('no .env file exists anywhere in the tree (including .env.example — WG-004 scope)', () => {
    const envFiles = walk(REPO_ROOT, (p) => {
      const name = p.split(/[\\/]/).pop() ?? '';
      return /^\.env(\..*)?$/.test(name) && !p.includes('node_modules');
    });
    expect(envFiles.map(rel)).toEqual([]);
  });

  it('no file under apps/*/src references OPENAI_* secrets or process.env at module scope', () => {
    const srcFiles = [
      ...walk(join(REPO_ROOT, 'apps/backend/src'), (p) => p.endsWith('.ts')),
      ...walk(join(REPO_ROOT, 'apps/frontend/src'), (p) => /\.(ts|tsx)$/.test(p)),
    ];
    expect(srcFiles.length).toBeGreaterThan(0);
    for (const file of srcFiles) {
      const text = stripComments(readText(file));
      for (const name of ENV_NAMES) expect(text, `${rel(file)} references ${name}`).not.toContain(name);
      // `process.env` is permitted only inside a function body in the bootstrap
      // (index.ts reads PORT inside main()); module-scope reads are forbidden.
      if (rel(file) === 'apps/backend/src/index.ts') {
        const moduleScopeReads = text.split('\n').filter((l) => /process\.env/.test(l) && !/^\s{2,}/.test(l));
        expect(moduleScopeReads).toEqual([]);
      } else {
        expect(text, `${rel(file)} references process.env`).not.toContain('process.env');
      }
    }
  });
});

describe('repository hygiene (TC-22)', () => {
  it('.gitignore covers node_modules, dist, .env*, ignores .synod-worktrees and whitelists .env.example', () => {
    const gitignore = readText(join(REPO_ROOT, '.gitignore'));
    expect(gitignore).toContain('node_modules');
    expect(gitignore).toContain('dist');
    expect(gitignore).toMatch(/^\.env/m);
    expect(gitignore).toContain('!.env.example');
    expect(gitignore).toContain('.synod-worktrees');
  });

  it('.editorconfig exists and is non-empty', () => {
    expect(readText(join(REPO_ROOT, '.editorconfig')).trim().length).toBeGreaterThan(0);
  });

  it('root tsconfig.json is solution-style (files: [] + references) and not a compilation unit', () => {
    const tsconfig = readJson(join(REPO_ROOT, 'tsconfig.json'));
    expect(tsconfig['files']).toEqual([]);
    const refs = tsconfig['references'] as { path: string }[];
    const paths = refs.map((r) => r.path);
    expect(paths).toContain('packages/contracts');
    expect(paths).toContain('apps/backend');
    expect(paths).toContain('apps/frontend');
    expect(tsconfig['compilerOptions']).toBeUndefined();
    expect(tsconfig['include']).toBeUndefined();
  });

  it('tsconfig.base.json holds strictness only — no include/files and no module settings', () => {
    const base = readJson(join(REPO_ROOT, 'tsconfig.base.json'));
    const co = base['compilerOptions'] as Json;
    expect(base['include']).toBeUndefined();
    expect(base['files']).toBeUndefined();
    expect(co['module']).toBeUndefined();
    expect(co['moduleResolution']).toBeUndefined();
    expect(co['strict']).toBe(true);
    expect(co['target']).toBe('ES2022');
  });
});
