#!/usr/bin/env node
// Runs the ABP proxy generator for the API clients, which live in libs/api.
//
//   node scripts/generate-proxy.mjs                 preview: generate into dist/proxy-preview, leave libs/api alone
//   node scripts/generate-proxy.mjs --in-place      generate straight into libs/api (rewrites many files; see below)
//   node scripts/generate-proxy.mjs [--in-place] <command> [args...]
//                                                   run that command instead of `abp generate-proxy -t ng -u <API_URL>`
//
// API_URL defaults to https://localhost:44320 (the generator would otherwise use environment.ts, which is production).
//
// Why a wrapper: the generator only ever reads and writes <sourceRoot>/app/proxy (src/app/proxy) and finds its lock file,
// generate-proxy.json, only there; it has no option to choose another folder. This script points src/app/proxy at the folder
// for the length of the command, then removes the link. It refuses to run if a real src/app/proxy folder exists.
//
// Why a preview by default: libs/api is hand-organised, not a plain generator output. A full regeneration rewrites hundreds
// of files and output that does not even type-check (webhook routes with {placeholders}). Take only what you need from
// dist/proxy-preview (a new service, enum or DTO, plus its index export) and merge it into libs/api by hand.
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const link = resolve(root, 'src', 'app', 'proxy');
const real = resolve(root, 'libs', 'api');
const preview = resolve(root, 'dist', 'proxy-preview');

const argv = process.argv.slice(2);
const inPlace = argv[0] === '--in-place';
const command = inPlace ? argv.slice(1) : argv;
const apiUrl = process.env.API_URL || 'https://localhost:44320';
const [cmd, ...args] = command.length
  ? command
  : ['abp', 'generate-proxy', '-t', 'ng', '-u', apiUrl];

if (!existsSync(resolve(real, 'generate-proxy.json'))) {
  console.error(
    'libs/api/generate-proxy.json is missing: the generator needs it as its lock file.',
  );
  process.exit(1);
}
if (existsSync(link) || safeLstat(link)) {
  console.error(
    'src/app/proxy already exists. Remove it (it should not be there) and run this again.',
  );
  process.exit(1);
}

let target = real;
if (!inPlace) {
  rmSync(preview, { recursive: true, force: true });
  cpSync(real, preview, { recursive: true });
  target = preview;
}

symlinkSync(target, link, 'junction'); // a junction on Windows (no admin rights needed), a plain symlink elsewhere
let status = 1;
try {
  status =
    spawnSync(cmd, args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
      .status ?? 1;
} finally {
  unlinkSync(link);
}

if (status === 0) {
  if (inPlace) {
    console.log(
      '\nGenerated into libs/api. Review `git status` and the diff, then prettier, check-proxy-routes, build and tests.',
    );
  } else {
    const { added, changed, removed } = compare(real, preview);
    console.log(
      `\nPreview in dist/proxy-preview (libs/api untouched): ${added.length} new, ${changed.length} different, ${removed.length} only in libs/api.`,
    );
    console.log('New files (candidates to take):');
    for (const f of added.slice(0, 40)) console.log('  ' + f);
    if (added.length > 40) console.log(`  ... and ${added.length - 40} more`);
  }
}
process.exit(status);

function safeLstat(p) {
  try {
    return lstatSync(p);
  } catch {
    return null;
  }
}

function files(dir, base = dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...files(p, base));
    else out.push(relative(base, p).replace(/\\/g, '/'));
  }
  return out;
}

function compare(a, b) {
  const fa = new Set(files(a));
  const fb = new Set(files(b));
  const added = [...fb].filter((f) => !fa.has(f)).sort();
  const removed = [...fa].filter((f) => !fb.has(f)).sort();
  const changed = [...fb].filter(
    (f) => fa.has(f) && readFileSync(join(a, f), 'utf8') !== readFileSync(join(b, f), 'utf8'),
  );
  return { added, changed, removed };
}
