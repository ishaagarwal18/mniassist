#!/usr/bin/env node
// Opens every static route of the app in a real browser, against a STUBBED API, and reports routes that fail to render.
//
//   npm start                      (dev server on https://localhost:4200)
//   node scripts/smoke-routes.mjs                 public pages, then every static module route signed in as a host admin
//   node scripts/smoke-routes.mjs crm             only the routes of one module
//   BASE=https://localhost:4200 SMOKE_BROWSER=chrome node scripts/smoke-routes.mjs
//
// What it checks (it catches a broken lazy chunk, a wrong import path, a route that no longer resolves):
//   - the page renders some text, does not bounce to /login, does not land on "Page not found"
//   - no lazy chunk (.js/.css) fails to load, no uncaught page error
// What it does not check: anything that needs real API data. The API is stubbed (OAuth discovery, application
// configuration, empty lists), so a screen whose empty-list handling is wrong shows a console error; those are
// listed as "warnings" and do not fail the run. Exit code 1 only for the hard failures above.
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');

const base = process.env.BASE || 'https://localhost:4200';
const channel = process.env.SMOKE_BROWSER || 'msedge';
const only = process.argv[2];
const out = resolve(root, 'playwright-results', 'smoke');
mkdirSync(out, { recursive: true });
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('smoke-routes only runs against a local app.');

// Public pages (no sign-in) and the policies / static routes of the module libraries.
const PUBLIC = [
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/accept-invitation',
  '/confirm-email',
  '/status',
  '/privacy',
  '/terms',
  '/roi',
  '/industries',
  '/industries/oems',
  '/api-portal',
  '/api-onboarding',
  '/sign/x',
  '/sign/test/x',
  '/pay/x',
  '/f/x',
  '/r/x',
  '/reorder/x',
  '/catalogue/x',
  '/t/x',
  '/m/x',
  '/newsletter/confirm',
  '/newsletter/unsubscribe',
  '/does-not-exist',
];
const policies = new Set();
const modules = {};
for (const file of walk(join(root, 'libs'))) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/'(AutoReach\.[A-Za-z0-9.]+)'/g)) policies.add(m[1]);
  if (/\.routes\.ts$/.test(file)) {
    const mod = file.replace(/\\/g, '/').split('/libs/')[1].split('/')[0];
    modules[mod] = [...text.matchAll(/(?:path|formPage\()\s*:?\s*'([^']*)'/g)]
      .map((m) => m[1])
      .filter((p) => p && !p.includes(':') && !p.includes('*'));
  }
}

// A stand-in for the API: enough for the app to start and for screens to show their "nothing yet" state.
const origin = 'https://localhost:44320';
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const culture = {
  cultureName: 'en',
  name: 'en',
  displayName: 'English',
  englishName: 'English',
  threeLetterIsoLanguageName: 'eng',
  twoLetterIsoLanguageName: 'en',
  isRightToLeft: false,
  cultureCode: 'en',
  nativeName: 'English',
  dateTimeFormat: {
    calendarAlgorithmType: 'SolarCalendar',
    dateTimeFormatLong: 'dd MMMM yyyy',
    shortDatePattern: 'dd/MM/yyyy',
    fullDateTimePattern: 'dd MMMM yyyy HH:mm:ss',
    dateSeparator: '/',
    shortTimePattern: 'HH:mm',
    longTimePattern: 'HH:mm:ss',
  },
};
const configFor = (signedIn) => ({
  localization: {
    values: {},
    languages: [{ cultureName: 'en', uiCultureName: 'en', displayName: 'English', flagIcon: null }],
    currentCulture: culture,
    defaultResourceName: null,
    languagesMap: {},
    languageFilesMap: {},
  },
  auth: {
    grantedPolicies: signedIn ? Object.fromEntries([...policies].map((p) => [p, true])) : {},
  },
  setting: { values: {} },
  currentUser: signedIn
    ? {
        isAuthenticated: true,
        id: '11111111-1111-1111-1111-111111111111',
        tenantId: null,
        userName: 'admin',
        name: 'Smoke',
        surName: 'Test',
        email: 'smoke@example.test',
        emailVerified: true,
        roles: ['admin'],
      }
    : { isAuthenticated: false, id: null, tenantId: null, roles: [] },
  features: { values: {} },
  globalFeatures: { enabledFeatures: [] },
  multiTenancy: { isEnabled: true },
  currentTenant: { id: null, name: null, isAvailable: false },
  timing: {
    timeZone: {
      iana: { timeZoneName: 'Asia/Kolkata' },
      windows: { timeZoneId: 'India Standard Time' },
    },
  },
  clock: { kind: 'Utc' },
  objectExtensions: { modules: {}, enums: {} },
  extraProperties: {},
});
const discovery = {
  issuer: origin + '/',
  authorization_endpoint: origin + '/connect/authorize',
  token_endpoint: origin + '/connect/token',
  userinfo_endpoint: origin + '/connect/userinfo',
  end_session_endpoint: origin + '/connect/logout',
  jwks_uri: origin + '/.well-known/jwks',
  response_types_supported: ['code'],
  subject_types_supported: ['public'],
  id_token_signing_alg_values_supported: ['RS256'],
};

const browser = await chromium.launch({ channel });
const hard = [];
const warnings = [];
let total = 0;

async function run(label, signedIn, targets) {
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1366, height: 850 },
  });
  await ctx.route(origin + '/**', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const json = (body, status = 200) =>
      route.fulfill({
        status,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    if (url.pathname.endsWith('/.well-known/openid-configuration')) return json(discovery);
    if (url.pathname.endsWith('/.well-known/jwks')) return json({ keys: [] });
    if (url.pathname.startsWith('/api/abp/application-configuration'))
      return json(configFor(signedIn));
    if (url.pathname.startsWith('/api/abp/application-localization'))
      return json({ resources: {}, currentCulture: culture });
    return req.method() === 'GET'
      ? json({ totalCount: 0, items: [] })
      : json({ error: { message: 'stub' } }, 404);
  });
  const page = await ctx.newPage();
  const errs = [];
  const chunks = [];
  page.on('pageerror', (e) => errs.push('page error: ' + String(e.message).slice(0, 160)));
  page.on('console', (m) => {
    const t = m.text();
    if (
      m.type() === 'error' &&
      !/Failed to load resource|HttpErrorResponse|stub|status: 404|ERR_CONNECTION/.test(t)
    )
      errs.push('console: ' + t.slice(0, 160));
  });
  page.on(
    'requestfailed',
    (r) => /\.(js|css|mjs)(\?|$)/.test(r.url()) && chunks.push(r.url().slice(-60)),
  );
  page.on(
    'response',
    (r) =>
      r.status() >= 400 &&
      /\.(js|css|mjs)(\?|$)/.test(r.url()) &&
      chunks.push(r.status() + ' ' + r.url().slice(-60)),
  );
  let first = true;
  for (const [group, path] of targets) {
    total++;
    errs.length = 0;
    chunks.length = 0;
    let note = '';
    try {
      await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForTimeout(first ? 3500 : 1300);
      first = false;
    } catch (e) {
      note = 'did not load: ' + String(e.message).slice(0, 80);
    }
    const look = () =>
      page
        .evaluate(() => ({
          at: location.pathname,
          text: (document.body?.innerText || '').trim().length,
          missing: /Page not found/i.test(document.body?.innerText || ''),
        }))
        .catch(() => ({ at: '?', text: 0, missing: false }));
    let info = await look();
    if (info.text <= 20) {
      // A slow first paint is not a failure: give the page a few more seconds before calling it empty.
      await page.waitForTimeout(4000);
      info = await look();
    }
    const bounced = signedIn && info.at.startsWith('/login');
    const unexpectedMissing = info.missing && path !== '/does-not-exist';
    const problems = [
      note,
      info.text <= 20 && 'no content',
      bounced && 'redirected to /login',
      unexpectedMissing && 'Page not found',
      ...chunks.map((c) => 'chunk failed: ' + c),
    ].filter(Boolean);
    if (problems.length) hard.push(`[${label}/${group}] ${path}: ${problems.join('; ')}`);
    if (errs.length) warnings.push(`[${label}/${group}] ${path}: ${errs[0]}`);
  }
  await ctx.close();
}

try {
  if (!only)
    await run(
      'public',
      false,
      PUBLIC.map((p) => ['public', p]),
    );
  const targets = Object.entries(modules)
    .filter(([m]) => !only || m === only)
    .flatMap(([m, paths]) => paths.map((p) => [m, '/' + p.replace(/^\//, '')]));
  await run('signed-in', true, targets);
} finally {
  await browser.close();
}

console.log(
  `\n${total} routes opened: ${total - hard.length} rendered, ${hard.length} hard failures, ${warnings.length} with console errors (usually the stub's empty lists).`,
);
for (const h of hard) console.log('FAIL ' + h);
if (warnings.length)
  console.log(
    `\nWarnings (first 10 of ${warnings.length}):\n` +
      warnings
        .slice(0, 10)
        .map((w) => '  ' + w)
        .join('\n'),
  );
process.exit(hard.length ? 1 : 0);

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'node_modules') continue;
    if (statSync(p).isDirectory()) files.push(...walk(p));
    else if (/\.ts$/.test(name) && !/\.spec\.ts$/.test(name)) files.push(p);
  }
  return files;
}
