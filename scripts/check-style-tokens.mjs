// Fails when a style uses a raw font size or breakpoint that the shared tokens already cover, so the type
// scale (src/styles/_tokens.scss, --ar-fs-*) and breakpoints (src/styles/_breakpoints.scss) don't drift.
//
//   npm run check:styles
//
// Allowed on purpose: display sizes over 20px, and media queries at widths no mixin stands for.
// A line can opt out with a trailing comment containing "style-tokens: allow".
//
// It also keeps three counts per file from growing (a ratchet, scripts/style-token-baseline.json): raw hex colours (they
// ignore the dark theme), radii a --ar-radius-* token already covers, and subtle card shadows the --ar-shadow-card token
// covers. Fix a file and the count may drop; `node scripts/check-style-tokens.mjs --update` records the lower numbers.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCAN = ['src/app', 'libs'].map((d) => join(ROOT, d));
// Widths the breakpoint mixins replace: use bp.phone / small / tablet / wide instead.
const COVERED_MAX = new Set([
  480, 520, 560, 600, 640, 720, 760, 767, 768, 800, 860, 880, 900, 960, 980, 1024, 1100, 1120, 1199,
  1200,
]);
const COVERED_MIN = new Set([1440]);

const FONT = /(font-size:\s*|font:\s*(?:italic\s+)?[0-9]{3}\s+)([0-9.]+)px/g;
const MEDIA = /@media \((max|min)-width:\s*(\d+)px\)/g;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(scss|ts)$/.test(name) && !/\.(spec|logic)\.ts$/.test(name)) yield p;
  }
}

const BASELINE = join(ROOT, 'scripts/style-token-baseline.json');
const HEX = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
const FALLBACK = /var\(--ar-[a-z0-9-]+,\s*#[0-9a-fA-F]{3,6}\)/g;
const RADIUS = /^\s*border-radius:\s*(4|6|7|8|10|12|999)px;/;
const SHADOW = /^\s*box-shadow:\s*0 1px [23]px rgba\(/;

function ratchetCounts(text) {
  const c = { hex: 0, radius: 0, shadow: 0 };
  for (const line of text.split('\n')) {
    if (line.includes('style-tokens: allow')) continue;
    // A raw colour inside a template string for a print window or e-mail is meant to stay raw.
    if (/style="|\bstyle='/.test(line)) continue;
    c.hex += (line.replace(FALLBACK, '').match(HEX) ?? []).length;
    if (RADIUS.test(line)) c.radius++;
    if (SHADOW.test(line)) c.shadow++;
  }
  return c;
}

const counts = {};
const problems = [];
for (const file of SCAN.flatMap((d) => [...files(d)])) {
  const text = readFileSync(file, 'utf8');
  const rc = ratchetCounts(text);
  if (rc.hex || rc.radius || rc.shadow) counts[relative(ROOT, file).replaceAll('\\', '/')] = rc;
  text.split('\n').forEach((line, i) => {
    if (line.includes('style-tokens: allow')) return;
    for (const m of line.matchAll(FONT)) {
      if (Number(m[2]) <= 20)
        problems.push(`${relative(ROOT, file)}:${i + 1}  ${m[2]}px → var(--ar-fs-xs|sm|md|lg|xl)`);
    }
    for (const m of line.matchAll(MEDIA)) {
      const w = Number(m[2]);
      if ((m[1] === 'max' && COVERED_MAX.has(w)) || (m[1] === 'min' && COVERED_MIN.has(w)))
        problems.push(
          `${relative(ROOT, file)}:${i + 1}  ${m[0]} → @include bp.phone|small|tablet|wide`,
        );
    }
  });
}

if (process.argv.includes('--update')) {
  writeFileSync(BASELINE, JSON.stringify(counts, null, 1) + '\n');
  console.log(`Baseline written for ${Object.keys(counts).length} files.`);
  process.exit(0);
}
const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
for (const [file, now] of Object.entries(counts)) {
  const was = baseline[file] ?? { hex: 0, radius: 0, shadow: 0 };
  if (now.hex > was.hex)
    problems.push(
      `${file}  ${now.hex} raw colours (was ${was.hex}) → use var(--ar-*) so dark mode follows`,
    );
  if (now.radius > was.radius)
    problems.push(`${file}  ${now.radius} raw radii (was ${was.radius}) → var(--ar-radius-*)`);
  if (now.shadow > was.shadow)
    problems.push(
      `${file}  ${now.shadow} raw card shadows (was ${was.shadow}) → var(--ar-shadow-card)`,
    );
}

if (problems.length) {
  console.error(`Raw sizes or breakpoints that a shared token covers (${problems.length}):\n`);
  console.error(problems.join('\n'));
  console.error(
    '\nUse the tokens/mixins, or add "style-tokens: allow" to a line that must stay raw.',
  );
  process.exit(1);
}
console.log('Style tokens: OK');
