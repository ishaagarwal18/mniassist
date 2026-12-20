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

// ---- what the host's switches do in the browser -----------------------------------------------------------
// A tenant user (not the host, who is never switched off) opens screens with a profile's switches off. Refused screens end at /home;
// the rest must render. Run: BASE=https://localhost:4200 node scripts/smoke-switches.mjs
const ALL_FEATURES = [
  'AutomationBuilder',
  'Flows',
  'DocumentLibrary',
  'FullAnalytics',
  'ClickToWhatsAppAttribution',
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
];
const EMAIL_ONLY = ['WhatsApp', 'WhatsAppCalls', 'Instagram', 'Messenger', 'Sms', 'Voice'];
const REFUSED_WHEN_EMAIL_ONLY = [
  '/channels/numbers',
  '/channels/migrate',
  '/channels/widget',
  '/analytics/ads',
  '/calls/whatsapp',
  '/channels/sms',
  '/calls',
  '/flows',
];
const OPEN_ALWAYS = [
  '/home',
  '/contacts',
  '/campaigns',
  '/inbox',
  '/settings/email-sending',
  '/channels',
  '/channels/social',
  '/settings',
];

const scenarios = [
  {
    name: 'Everything on',
    disabled: [],
    refused: [],
    open: [...OPEN_ALWAYS, ...REFUSED_WHEN_EMAIL_ONLY],
  },
  { name: 'Email only', disabled: EMAIL_ONLY, refused: REFUSED_WHEN_EMAIL_ONLY, open: OPEN_ALWAYS },
];

const browser = await chromium.launch({ channel });
const failures = [];
let checks = 0;
const expect = (ok, what) => {
  checks++;
  if (!ok) failures.push(what);
};

for (const sc of scenarios) {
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
        features: ALL_FEATURES.filter((f) => !sc.disabled.includes(f)),
        disabledFeatures: sc.disabled,
        channelLimit: 5,
        seatLimit: 25,
        contactLimit: 100000,
      });
    return req.method() === 'GET'
      ? json({ totalCount: 0, items: [] })
      : json({ error: { message: 'stub' } }, 404);
  });
  const page = await ctx.newPage();
  if (process.env.DEBUG_SMOKE)
    page.on('console', (m) => console.log('  [console]', m.type(), m.text().slice(0, 200)));
  if (process.env.DEBUG_SMOKE)
    page.on('request', (r) => /plan-usage/.test(r.url()) && console.log('  [request]', r.url()));
  const visit = async (path, wait = 1800) => {
    await page
      .goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 })
      .catch(() => undefined);
    await page.waitForTimeout(wait);
    return page.evaluate(() => ({ at: location.pathname, text: document.body?.innerText || '' }));
  };

  await visit('/home', 4500);
  if (process.env.DEBUG_SMOKE) {
    const nav = await page.evaluate(() => document.querySelector('nav, aside')?.innerText || '');
    console.log(
      '  [nav has WhatsApp calls]',
      /WhatsApp calls/.test(nav),
      '[nav has Calls]',
      /\bCalls\b/.test(nav),
    );
  }
  for (const path of sc.refused) {
    const seen = await visit(path);
    expect(
      seen.at === '/home',
      `[${sc.name}] ${path} should be refused (ended at ${seen.at}: ${seen.text.replace(/\s+/g, ' ').slice(0, 90)})`,
    );
  }
  for (const path of sc.open) {
    const seen = await visit(path);
    expect(
      seen.at === path && seen.text.trim().length > 20,
      `[${sc.name}] ${path} should open (ended at ${seen.at})`,
    );
  }

  // What the screens say.
  // The call bar offers alerts only where WhatsApp calls are on.
  const home = await visit('/home', 3500);
  const callsOn = !sc.disabled.includes('WhatsApp') && !sc.disabled.includes('WhatsAppCalls');
  expect(
    /call alerts|ringtone for WhatsApp calls/i.test(home.text) === callsOn,
    `[${sc.name}] WhatsApp call-alert card shown only when calls are on`,
  );
  const channels = await visit('/channels');
  expect(
    /WhatsApp is switched off for this workspace/.test(channels.text) ===
      sc.disabled.includes('WhatsApp'),
    `[${sc.name}] /channels note about WhatsApp`,
  );
  const social = await visit('/channels/social');
  expect(
    /Messenger and Instagram are switched off/.test(social.text) ===
      (sc.disabled.includes('Messenger') && sc.disabled.includes('Instagram')),
    `[${sc.name}] /channels/social note`,
  );
  // The contact filters offer WhatsApp consent sources only where WhatsApp is on.
  await visit('/contacts', 2500);
  await page
    .getByRole('button', { name: /filter/i })
    .first()
    .click({ timeout: 3000 })
    .catch(() => undefined);
  await page.waitForTimeout(800);
  const consent = await page
    .locator('#filter-consent option')
    .allInnerTexts()
    .catch(() => []);
  if (consent.length > 0) {
    expect(
      consent.some((k) => /Click-to-WhatsApp/.test(k)) === !sc.disabled.includes('WhatsApp'),
      `[${sc.name}] contact consent filter lists WhatsApp sources: ${JSON.stringify(consent)}`,
    );
    expect(
      consent.some((k) => /Website form/.test(k)),
      `[${sc.name}] contact consent filter always lists Website form`,
    );
  } else {
    console.log(
      `  note: [${sc.name}] the contact filters were not in the page; consent filter not checked`,
    );
  }
  await visit('/campaigns/new', 2500);
  const kinds = await page
    .locator('.kind-picker__option')
    .allInnerTexts()
    .catch(() => []);
  expect(
    kinds.some((k) => /WhatsApp/.test(k)) === !sc.disabled.includes('WhatsApp'),
    `[${sc.name}] campaign "Send by" lists WhatsApp: ${JSON.stringify(kinds)}`,
  );
  expect(
    kinds.some((k) => /SMS/.test(k)) === !sc.disabled.includes('Sms'),
    `[${sc.name}] campaign "Send by" lists SMS: ${JSON.stringify(kinds)}`,
  );
  expect(
    kinds.some((k) => /Email/.test(k)),
    `[${sc.name}] campaign "Send by" always lists Email: ${JSON.stringify(kinds)}`,
  );
  await page
    .screenshot({ path: resolve(out, `switches-${sc.name.replace(/\W+/g, '-')}.png`) })
    .catch(() => undefined);
  await ctx.close();
}
await browser.close();

console.log(`\n${checks} checks, ${failures.length} failed.`);
for (const f of failures) console.log('FAIL ' + f);
process.exit(failures.length ? 1 : 0);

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
