#!/usr/bin/env node
// Groups Angular features by business module (ADR-0001): src/app/features/<feature> -> src/app/features/<module>/<feature>.
//
//   node scripts/move-feature-to-module.mjs <module> [--dry-run]
//
// The module and its features come from ../autoreach-api/docs/architecture/modules.json (or MODULES_JSON=<path>). Every feature of the
// module that is still at features/<feature> is moved with `git mv`, then every relative import, `vi.mock`, `import()` and Sass
// `@use` that pointed into or out of a moved folder is rewritten. Nothing else changes: no route, URL, selector or behaviour.
//
// Each stage must still pass: npx ng build, npm test, node scripts/check-proxy-routes.mjs, npm run check:styles,
// and python ../autoreach-api/scripts/check-modules.py.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const features = path.join(src, 'app', 'features');
const manifestPath =
  process.env.MODULES_JSON ?? path.resolve(root, '..', 'autoreach-api', 'docs', 'architecture', 'modules.json');

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const moduleId = args.find((a) => !a.startsWith('--'));
if (!moduleId) {
  console.error('usage: node scripts/move-feature-to-module.mjs <module> [--dry-run]');
  process.exit(2);
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const mod = manifest.modules[moduleId];
if (!mod) {
  console.error(`unknown module "${moduleId}". Modules: ${Object.keys(manifest.modules).join(', ')}`);
  process.exit(2);
}

// old absolute dir -> new absolute dir. A feature may be flat (features/<f>) or already in another module's folder
// (features/<other>/<f>), e.g. after the map changed which module owns it.
const moves = new Map();
const groups = Object.keys(manifest.modules);
for (const f of mod.web.features) {
  const to = path.join(features, moduleId, f);
  if (fs.existsSync(to)) continue;
  const flat = path.join(features, f);
  // features/<f> is a source unless it is the module folder of a feature that shares its name (features/billing/billing).
  const flatIsGroup = groups.includes(f) && fs.existsSync(path.join(flat, f));
  const candidates = [flatIsGroup ? null : flat, ...groups.map((g) => path.join(features, g, f))];
  const from = candidates.find((c) => c && c !== to && fs.existsSync(c) && fs.statSync(c).isDirectory());
  if (from) moves.set(from, to);
}
if (moves.size === 0) {
  console.log(`Nothing to move for "${moduleId}": its features are already grouped (or have no folder).`);
  process.exit(0);
}
const mapPath = (abs) => {
  for (const [from, to] of moves) {
    if (abs === from) return to;
    if (abs.startsWith(from + path.sep)) return to + abs.slice(from.length);
  }
  return abs;
};

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.angular') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|scss)$/.test(e.name)) out.push(p);
  }
  return out;
};

const exists = (t) => {
  const c = [t, t + '.ts', t + '.d.ts', t + '.scss', t + '.html', t + '.json', t + '.css', path.join(t, 'index.ts'),
    path.join(path.dirname(t), '_' + path.basename(t) + '.scss'), path.join(path.dirname(t), '_' + path.basename(t) + '.sass'),
    path.join(t, '_index.scss')];
  return c.some((x) => fs.existsSync(x));
};

const literal = /(['"`])(\.{1,2}\/[^'"`\r\n]*)\1/g;
let rewritten = 0;
const changes = []; // [oldFile, newFile, newText]
for (const file of walk(src)) {
  const text = fs.readFileSync(file, 'utf8');
  const newFile = mapPath(file);
  let touched = false;
  const out = text.replace(literal, (whole, q, spec) => {
    const target = path.resolve(path.dirname(file), spec);
    if (!exists(target)) return whole;
    const newTarget = mapPath(target);
    if (newFile === file && newTarget === target) return whole;
    let rel = path.relative(path.dirname(newFile), newTarget).split(path.sep).join('/');
    if (!rel.startsWith('.')) rel = './' + rel;
    if (spec.endsWith('/') && !rel.endsWith('/')) rel += '/';
    if (rel === spec) return whole;
    touched = true;
    rewritten++;
    return q + rel + q;
  });
  if (touched || newFile !== file) changes.push([file, newFile, touched ? out : null]);
}

console.log(`${moduleId}: moving ${moves.size} feature folder(s): ${[...moves.keys()].map((f) => path.basename(f)).join(', ')}`);
console.log(`${rewritten} relative path(s) to rewrite in ${changes.filter((c) => c[2] !== null).length} file(s)`);
if (dry) process.exit(0);

// Move through a temporary name so a feature named like its module (features/billing -> features/billing/billing) works.
const stage = new Map();
for (const [from, to] of moves) {
  const tmp = from + '.__moving__';
  stage.set(from, [tmp, to]);
  execFileSync('git', ['mv', from, tmp], { cwd: root });
}
for (const [, [tmp, to]] of stage) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  execFileSync('git', ['mv', tmp, to], { cwd: root });
}
for (const [, newFile, text] of changes) {
  if (text !== null) fs.writeFileSync(newFile, text, 'utf8');
}
console.log('Moved. Now: npx ng build, npm test, node scripts/check-proxy-routes.mjs, npm run check:styles, python ../autoreach-api/scripts/check-modules.py');
