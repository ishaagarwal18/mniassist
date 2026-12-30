// Run after `ng build`. WhatsApp, LinkedIn and many crawlers do not run the app, so every address showed
// the home page's title and description. This writes a copy of index.html for each public page with its
// own, at <page>/index.html, which the web server serves before falling back to the app.
// index.html itself is left alone: every other address falls back to it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = process.argv[2] ?? join(root, 'dist', 'autoreach-web', 'browser');
const site = 'https://mniassist.com';

const pages = JSON.parse(readFileSync(join(root, 'src', 'app', 'page-meta.json'), 'utf8'));
const shell = readFileSync(join(out, 'index.html'), 'utf8');

const listed = [
  ...readFileSync(join(root, 'public', 'sitemap.xml'), 'utf8').matchAll(/<loc>(.*?)<\/loc>/g),
].map((m) => new URL(m[1]).pathname);
const unmatched = [
  ...listed.filter((p) => !pages[p]),
  ...Object.keys(pages).filter((p) => !listed.includes(p)),
];
if (unmatched.length) {
  throw new Error(`page-meta.json and sitemap.xml differ: ${unmatched.join(', ')}`);
}

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function replace(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html has no match for ${pattern}`);
  return html.replace(pattern, (_, before, after) => before + value + after);
}

let written = 0;
for (const [path, page] of Object.entries(pages)) {
  if (path === '/') continue;
  const title = escape(page.title);
  const description = escape(page.description);
  const url = site + path;
  let html = shell;
  html = replace(html, /(<title>)[^<]*(<\/title>)/, title);
  html = replace(html, /(<meta\s+name="description"\s+content=")[^"]*(")/, description);
  html = replace(html, /(<meta\s+property="og:title"\s+content=")[^"]*(")/, title);
  html = replace(html, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, description);
  html = replace(
    html,
    /()(<\/head>)/,
    `<meta property="og:url" content="${url}"><link rel="canonical" href="${url}">`,
  );
  mkdirSync(join(out, path), { recursive: true });
  writeFileSync(join(out, path, 'index.html'), html);
  written++;
}
console.log(`Wrote ${written} page previews.`);
