// Fails when a public page would download code it does not use. One import from a library's index (such as
// `@autoreach/ui` for a single icon) brings in the whole library, data grids and date pickers included.
//
// Follows the static imports of each public page through the source; write-page-previews.mjs runs it after
// the build. Also on its own: node scripts/check-public-imports.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// The API sign-up and portal pages are not here: they use the sign-in frame, which needs the UI library.
const PAGES = [
  'landing',
  'solution-page',
  'industry-page',
  'roi-calculator',
  'edition-page',
  'comparison-page',
  'resources-page',
  'security-page',
].map((name) => `libs/onboarding/landing/${name}.ts`);

// The home page's language button is the one Syncfusion control a public page uses.
const ALLOWED = ['@syncfusion/ej2-angular-buttons', '@syncfusion/ej2-base'];

const ALIASES = [
  ['@autoreach/api', 'libs/api'],
  ['@autoreach/core/', 'libs/core/'],
  ['@autoreach/layout/', 'libs/layout/'],
  ['@autoreach/', 'libs/'],
  ['@env/', 'src/environments/'],
  ['@app/', 'src/app/'],
];

const isFile = (path) => existsSync(path) && statSync(path).isFile();

function resolveImport(root, from, specifier) {
  let base;
  if (specifier.startsWith('.')) base = resolve(dirname(from), specifier);
  else {
    const alias = ALIASES.find(([prefix]) => specifier.startsWith(prefix));
    if (!alias) return null;
    base = join(root, alias[1] + specifier.slice(alias[0].length));
  }
  return [`${base}.ts`, join(base, 'index.ts'), base].find(isFile) ?? null;
}

/** The modules a file loads as soon as it is loaded: not `import type`, not `import()`. */
function staticImports(file) {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  return source.statements
    .filter((statement) => {
      if (ts.isImportDeclaration(statement)) {
        const clause = statement.importClause;
        if (!clause) return true;
        if (clause.isTypeOnly) return false;
        const named = clause.namedBindings;
        return !(
          !clause.name &&
          named &&
          ts.isNamedImports(named) &&
          named.elements.every((element) => element.isTypeOnly)
        );
      }
      return ts.isExportDeclaration(statement) && !statement.isTypeOnly;
    })
    .map((statement) => statement.moduleSpecifier?.text)
    .filter(Boolean);
}

/** One line for each public page that reaches a Syncfusion package it should not, with the way there. */
export function publicImportProblems(root, pages = PAGES) {
  const problems = [];
  for (const page of pages) {
    const start = join(root, page);
    if (!isFile(start)) throw new Error(`check-public-imports: no file ${page}`);
    const cameFrom = new Map([[start, null]]);
    const queue = [start];
    let found = null;
    while (queue.length && !found) {
      const file = queue.shift();
      for (const specifier of staticImports(file)) {
        const name = specifier.split('/').slice(0, 2).join('/');
        if (specifier.startsWith('@syncfusion/') && !ALLOWED.includes(name)) {
          found = { file, name };
          break;
        }
        const next = resolveImport(root, file, specifier);
        if (next && !cameFrom.has(next)) {
          cameFrom.set(next, file);
          queue.push(next);
        }
      }
    }
    if (!found) continue;
    const chain = [];
    for (let file = found.file; file; file = cameFrom.get(file)) {
      chain.unshift(relative(root, file).replaceAll('\\', '/'));
    }
    problems.push(`${chain.join(' -> ')} -> ${found.name}`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const problems = publicImportProblems(join(import.meta.dirname, '..'));
  if (problems.length) {
    console.error(`Public pages load code they should not:\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log(`${PAGES.length} public pages load no grids or date pickers.`);
}
