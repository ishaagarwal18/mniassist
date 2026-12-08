// Fails when a style uses a raw font size or breakpoint that the shared tokens already cover, so the type
// scale (src/styles/_tokens.scss, --ar-fs-*) and breakpoints (src/styles/_breakpoints.scss) don't drift.
//
//   npm run check:styles
//
// Allowed on purpose: display sizes over 20px, and media queries at widths no mixin stands for.
// A line can opt out with a trailing comment containing "style-tokens: allow".
import { readFileSync, readdirSync, statSync } from 'node:fs';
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

const problems = [];
for (const file of SCAN.flatMap((d) => [...files(d)])) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (line.includes('style-tokens: allow')) return;
      for (const m of line.matchAll(FONT)) {
        if (Number(m[2]) <= 20)
          problems.push(
            `${relative(ROOT, file)}:${i + 1}  ${m[2]}px → var(--ar-fs-xs|sm|md|lg|xl)`,
          );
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

if (problems.length) {
  console.error(`Raw sizes or breakpoints that a shared token covers (${problems.length}):\n`);
  console.error(problems.join('\n'));
  console.error(
    '\nUse the tokens/mixins, or add "style-tokens: allow" to a line that must stay raw.',
  );
  process.exit(1);
}
console.log('Style tokens: OK');
