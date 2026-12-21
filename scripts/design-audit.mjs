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

// A design audit: opens every route as a signed-in workspace user (empty stub data), takes a screenshot and measures the things a
// screenshot cannot show: overflow, unnamed controls, unlabelled fields, small targets, heading order, images without text.
// Run: BASE=https://localhost:4201 node scripts/design-audit.mjs   (screenshots in playwright-results/design, report in report.json)
import { writeFileSync as write } from 'node:fs';
const shots = resolve(root, 'playwright-results', 'design');
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ channel });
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
  if (url.pathname.startsWith('/api/abp/application-configuration')) {
    const c = configFor(true);
    c.currentUser.tenantId = '22222222-2222-2222-2222-222222222222';
    c.currentTenant = {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Smoke workspace',
      isAvailable: true,
    };
    return json(c);
  }
  if (url.pathname.startsWith('/api/abp/application-localization'))
    return json({ resources: {}, currentCulture: culture });
  if (url.pathname === '/api/auto-reach/billing/plan-usage')
    return json({
      plan: 2,
      planName: 'Pro',
      edition: 0,
      features: [
        'AutomationBuilder',
        'Flows',
        'DocumentLibrary',
        'FullAnalytics',
        'PipelineCrm',
        'PublicApi',
        'Connectors',
        'Payments',
        'Helpdesk',
        'AiAssistant',
        'Voice',
        'Sms',
        'Email',
        'InstalledBase',
        'SalesAndPurchasing',
        'Finance',
        'FieldService',
      ],
      disabledFeatures: [],
      channelLimit: 5,
      seatLimit: 25,
      contactLimit: 100000,
    });
  return req.method() === 'GET'
    ? json({ totalCount: 0, items: [] })
    : json({ error: { message: 'stub' } }, 404);
});
const page = await ctx.newPage();
const report = [];
const targets = Object.entries(modules)
  .filter(([m]) => !only || m === only)
  .flatMap(([m, paths]) => paths.map((p) => [m, '/' + p.replace(/^\//, '')]))
  .filter(([, p]) => !process.env.AUDIT_PATH || p === process.env.AUDIT_PATH);
let first = true;
for (const [module, path] of targets) {
  // A screen that throws on the stub's empty data leaves its buttons unrendered; count the errors so that shows in the report.
  let consoleErrors = 0;
  const onConsole = (m) => {
    if (m.type() === 'error') consoleErrors++;
  };
  page.on('console', onConsole);
  await page
    .goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 })
    .catch(() => undefined);
  await page.waitForTimeout(first ? 4000 : Number(process.env.AUDIT_WAIT) || 1400);
  first = false;
  const audit = await page
    .evaluate(() => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
      };
      const name = (el) =>
        (
          el.getAttribute('aria-label') ||
          el.getAttribute('title') ||
          el.innerText ||
          el.textContent ||
          ''
        ).trim() ||
        el.getAttribute('aria-labelledby') ||
        (el.querySelector('img[alt]')?.getAttribute('alt') ?? '');
      const buttons = [...document.querySelectorAll('button, [role=button], a[href]')].filter(
        visible,
      );
      const unnamedEls = buttons.filter((b) => !name(b));
      const unnamed = unnamedEls.length;
      const unnamedDesc = unnamedEls
        .slice(0, 6)
        .map(
          (b) =>
            b.innerHTML.slice(0, 160) +
            ' || ' +
            (b.getAttribute('class') ?? '') +
            ' || ' +
            getComputedStyle(b).fontSize +
            ' ' +
            getComputedStyle(b).color +
            ' ' +
            getComputedStyle(b).width,
        );
      const smallEls = buttons.filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width < 24 || r.height < 24;
      });
      const small = smallEls.length;
      const smallDesc = smallEls
        .slice(0, 6)
        .map(
          (b) =>
            `${b.tagName.toLowerCase()}${typeof b.className === 'string' && b.className ? '.' + b.className.trim().split(/\s+/)[0] : ''} ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)} "${(b.innerText || '').trim().slice(0, 30)}" in ${(b.parentElement?.tagName ?? '').toLowerCase()}.${(b.parentElement?.className?.toString() ?? '').split(/\s+/)[0]}`,
        );
      const fields = [
        ...document.querySelectorAll(
          'input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea',
        ),
      ].filter(visible);
      const unlabelled = fields.filter(
        (f) =>
          !(
            f.getAttribute('aria-label') ||
            f.getAttribute('aria-labelledby') ||
            (f.id && document.querySelector(`label[for="${f.id}"]`)) ||
            f.closest('label') ||
            f.getAttribute('placeholder')
          ),
      ).length;
      const imgsNoAlt = [...document.querySelectorAll('img')].filter(
        (i) => visible(i) && !i.hasAttribute('alt'),
      ).length;
      const hs = [...document.querySelectorAll('h1,h2,h3,h4')]
        .filter(visible)
        .map((h) => +h.tagName[1]);
      const jumps = hs.filter((l, i) => i > 0 && l - hs[i - 1] > 1).length;
      const h1s = hs.filter((l) => l === 1).length;
      const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const tiny = [...document.querySelectorAll('body *')].filter(
        (e) =>
          e.children.length === 0 &&
          (e.textContent || '').trim().length > 2 &&
          visible(e) &&
          parseFloat(getComputedStyle(e).fontSize) < 11,
      ).length;
      return {
        at: location.pathname,
        title: document.title,
        textLength: (document.body.innerText || '').trim().length,
        h1s,
        jumps,
        unnamed,
        unnamedDesc,
        small,
        smallDesc,
        unlabelled,
        imgsNoAlt,
        overflowX,
        tiny,
        lang: document.documentElement.lang,
      };
    })
    .catch(() => null);
  const file = path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'root';
  await page
    .screenshot({ path: resolve(shots, module + '__' + file + '.png') })
    .catch(() => undefined);
  page.off('console', onConsole);
  report.push({ module, path, consoleErrors, ...audit });
}
await browser.close();
write(resolve(shots, 'report.json'), JSON.stringify(report, null, 1));
console.log('audited', report.length, 'routes');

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
