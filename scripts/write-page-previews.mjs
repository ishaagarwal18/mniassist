// Run after `ng build`. WhatsApp, LinkedIn and many crawlers do not run the app, so every address showed
// the home page's title and description. This writes a copy of index.html for each public page with its
// own, at <page>/index.html, which the web server serves before falling back to the app.
// Each also gets a <noscript> block with its heading, description and links to the other public pages, so a
// crawler that runs no JavaScript does not see an empty body. index.html gets the home page's block; its head
// is left alone, because every other address falls back to it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FAQ_QUESTIONS } from '../libs/onboarding/landing/faq-questions.ts';
import { publicImportProblems } from './check-public-imports.mjs';
import { firstScreen, industryScreen, roiScreen, solutionScreen } from './first-screen.mjs';

const root = join(import.meta.dirname, '..');
const out = process.argv[2] ?? join(root, 'dist', 'autoreach-web', 'browser');
const site = 'https://mniassist.com';

const problems = publicImportProblems(root);
if (problems.length) {
  throw new Error(`Public pages load code they should not:\n${problems.join('\n')}`);
}

const pages = JSON.parse(readFileSync(join(root, 'src', 'app', 'page-meta.json'), 'utf8'));
// Without the blocks from an earlier run, so running twice on one build does not add them twice.
const shell = readFileSync(join(out, 'index.html'), 'utf8')
  .replace(/<noscript data-preview>[\s\S]*?<\/noscript>/, '')
  .replace(/<!--first-screen-->[\s\S]*?<!--\/first-screen-->/, '')
  .replace(/<script type="application\/ld\+json" data-faq>[\s\S]*?<\/script>/, '');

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

const name = (path) => (path === '/' ? 'Home' : pages[path].title.replace(/ · MNI Assist$/, ''));
const links = Object.keys(pages)
  .map((path) => `<li><a href="${path}">${escape(name(path))}</a></li>`)
  .join('');

function withContent(html, path) {
  const heading = path === '/' ? pages[path].title : name(path);
  const block =
    `<noscript data-preview><h1>${escape(heading)}</h1><p>${escape(pages[path].description)}</p>` +
    `<nav><ul>${links}</ul></nav></noscript>`;
  return replace(html, /(<body[^>]*>)()/, block);
}

// The FAQ is on the home page only. "<" is escaped so that no answer can close the script element.
const faq = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_QUESTIONS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}).replace(/</g, '\\u003c');
// The home page's first screen, shown while the app starts (see first-screen.mjs).
const screen = firstScreen(root, process.env.BUILD_CONFIGURATION);
const home = replace(
  replace(withContent(shell, '/'), /(<app-root><\/app-root>)()/, screen),
  /()(<\/body>)/,
  `<script type="application/ld+json" data-faq>${faq}</script>`,
);
writeFileSync(join(out, 'index.html'), home);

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
  // The pages that ads and searches land on also carry their first screen.
  const solution = /^\/solutions\/(.+)$/.exec(path)?.[1];
  const industry = /^\/industries(?:\/(.+))?$/.exec(path);
  const own = solution
    ? solutionScreen(root, process.env.BUILD_CONFIGURATION, solution)
    : industry
      ? industryScreen(root, industry[1] ?? null)
      : path === '/roi'
        ? roiScreen(root)
        : null;
  if (own) html = replace(html, /(<app-root><\/app-root>)()/, own);
  mkdirSync(join(out, path), { recursive: true });
  writeFileSync(join(out, path, 'index.html'), withContent(html, path));
  written++;
}
// llms.txt tells AI assistants what the product is and where to read about it. Without the file the web
// server answers that address with the app's page.
const entry = ([path, page]) => `- [${name(path)}](${site}${path}): ${page.description}`;
writeFileSync(
  join(out, 'llms.txt'),
  [
    '# MNI Assist',
    '',
    `> ${pages['/'].description}`,
    '',
    'MNI Assist is a product of Emnisoft Private Limited, Ahmedabad, India. Contact: admin@mniassist.com',
    '',
    '## Pages',
    '',
    ...Object.entries(pages).map(entry),
    '',
  ].join('\n'),
);

console.log(`Wrote ${written} page previews and llms.txt.`);
