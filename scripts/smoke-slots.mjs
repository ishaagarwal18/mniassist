#!/usr/bin/env node
// Checks, in a real browser, that every slot panel a later module provides to an earlier one actually appears on its screen.
//
//   npm start                          (dev server on https://localhost:4200)
//   node scripts/smoke-slots.mjs       (BASE and SMOKE_BROWSER work as in smoke-routes.mjs)
//
// The API is stubbed with just enough data for each screen to show the control that opens the panel:
//   - Customer 360 (communication) shows the at-risk card (crm) and, on the Projects tab, the projects list (operations)
//   - the Channels voice-agent page (communication) shows the voice agent dialog (voice)
//   - the enquiry drawer (crm) shows calls (voice) and tickets (service) on its "Calls & tickets" tab
//   - the contacts list and the inbox (communication) open the re-order link dialog (service); the inbox opens the call dialog (voice)
//   - a vendor bill (operations) shows the OEM special-price warning (accounting), and the spares page (crm) opens the re-order link (service)
//   - the machine page (crm) shows the digital twin's overview, live, documents and timeline tabs (digitaltwin)
// ONLY=text runs just the checks whose name contains it; SHOTS=dir saves a screenshot of each one that fails.
// Exit code 1 if any panel does not appear.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.env.BASE || 'https://localhost:4200';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('smoke-slots only runs against a local app.');

const policies = new Set();
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (name === 'node_modules') continue;
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.ts$/.test(name) && !/\.spec\.ts$/.test(name))
      for (const m of readFileSync(p, 'utf8').matchAll(/'(AutoReach\.[A-Za-z0-9.]+)'/g))
        policies.add(m[1]);
  }
})(join(root, 'libs'));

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
const config = {
  localization: {
    values: {},
    languages: [{ cultureName: 'en', uiCultureName: 'en', displayName: 'English', flagIcon: null }],
    currentCulture: culture,
    defaultResourceName: null,
    languagesMap: {},
    languageFilesMap: {},
  },
  auth: { grantedPolicies: Object.fromEntries([...policies].map((p) => [p, true])) },
  setting: { values: {} },
  currentUser: {
    isAuthenticated: true,
    id: '11111111-1111-1111-1111-111111111111',
    tenantId: null,
    userName: 'admin',
    name: 'Smoke',
    surName: 'Test',
    email: 'smoke@example.test',
    emailVerified: true,
    roles: ['admin'],
  },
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
};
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

const id = '22222222-2222-2222-2222-222222222222';
const data = {
  customer360: {
    id,
    contactId: id,
    contactName: 'Smoke Contact',
    isAccountView: true,
    customerName: 'Smoke Industries',
    accountId: id,
    accountName: 'Smoke Industries',
    credit: { totalOwedInPaise: 0, totalOnOrderInPaise: 0, totalOverdueInPaise: 0, onHold: false },
    lifetimeRevenueInPaise: 0,
    totalOrdersCount: 0,
    activeOrdersCount: 0,
    totalChallansCount: 0,
    totalInvoicesCount: 0,
    openTicketsCount: 0,
    installedAssetsCount: 0,
    recentOrders: [],
    recentChallans: [],
    recentInvoices: [],
    openTickets: [],
    installedAssets: [],
    timeline: [],
  },
  enquiry: {
    id,
    title: 'Smoke enquiry',
    reference: 'ENQ-1',
    contactId: id,
    contactDisplayName: 'Smoke Contact',
    contactCompanyName: 'Smoke Co',
    stage: 0,
    stageName: 'New',
    timeline: [],
    quotations: [],
    scoreFactors: [],
    attributes: {},
  },
  vendorBill: {
    id,
    billNumber: 'VB-1',
    vendorInvoiceNumber: 'INV-1',
    vendorInvoiceDateUtc: new Date().toISOString(),
    supplierId: id,
    supplierName: 'Smoke Supplier',
    status: 1,
    threeWayMatchStatus: 0,
    dueDateUtc: new Date().toISOString(),
    subtotalInPaise: 100000,
    discountInPaise: 0,
    cgstInPaise: 0,
    sgstInPaise: 0,
    igstInPaise: 0,
    totalTaxInPaise: 0,
    tdsRateBasisPoints: 0,
    tdsDeductedInPaise: 0,
    grandTotalInPaise: 100000,
    netPayableInPaise: 100000,
    paidAmountInPaise: 0,
    balanceDueInPaise: 100000,
    gstr2bMatchStatus: 0,
    isReverseCharge: false,
    lines: [],
    payments: [],
  },
  machine: {
    id,
    contactId: id,
    contactDisplayName: 'Smoke Contact',
    serialNumber: 'SN-1',
    partNumber: 'PN-100',
    description: 'Smoke press',
    make: 'Smoke',
    model: 'SP-1',
    isRetired: false,
    criticality: 1,
  },
  spaFlags: [
    {
      vendorBillLineId: id,
      lineNumber: 1,
      partNumber: 'PN-100',
      billedUnitPriceInPaise: 12000,
      specialBuyInPaise: 10000,
      overchargedInPaise: 2000,
      spaId: id,
      spaReference: 'SPA-1',
    },
  ],
  sparesDue: [
    {
      id,
      assetId: id,
      machine: 'Smoke press',
      contactId: id,
      contactName: 'Smoke Contact',
      partNumber: 'PN-100',
      description: 'Filter',
      quantity: 1,
      dueOn: new Date().toISOString(),
      daysToDue: 3,
      state: 'Due',
      followUpCount: 0,
    },
  ],
  contact: {
    id,
    displayName: 'Smoke Contact',
    waId: '919800000000',
    companyName: 'Smoke Co',
    email: 's@example.test',
    tags: [],
    isOptedIn: true,
    customFields: {},
  },
  conversation: {
    id,
    contactId: id,
    contactDisplayName: 'Smoke Contact',
    contactWaId: '919800000000',
    contactCompanyName: 'Smoke Co',
    channelKind: 0,
    state: 0,
    status: 0,
    priority: 1,
    unreadCount: 0,
    lastMessagePreview: 'Hello',
    isWindowOpen: true,
    windowExpiresAtUtc: new Date(Date.now() + 3600e3).toISOString(),
    lastMessageAtUtc: new Date().toISOString(),
  },
};

const browser = await chromium.launch({ channel: process.env.SMOKE_BROWSER || 'msedge' });
const results = [];

async function check(label, selector, steps, text, viewport = { width: 1366, height: 900 }) {
  if (process.env.ONLY && !label.includes(process.env.ONLY)) return;
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport,
  });
  await ctx.route(origin + '/**', (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const path = u.pathname;
    const json = (body, status = 200) =>
      route.fulfill({
        status,
        headers: { ...cors, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (path.endsWith('/.well-known/openid-configuration')) return json(discovery);
    if (path.endsWith('/.well-known/jwks')) return json({ keys: [] });
    if (path.startsWith('/api/abp/application-configuration')) return json(config);
    if (path.startsWith('/api/abp/application-localization'))
      return json({ resources: {}, currentCulture: culture });
    if (req.method() === 'POST' && path.startsWith('/api/auto-reach/spa/check-vendor-bill/'))
      return json(data.spaFlags);
    if (req.method() !== 'GET') return json({ error: { message: 'stub' } }, 404);
    if (path === '/api/auto-reach/vendor-bill/' + id) return json(data.vendorBill);
    if (path === '/api/auto-reach/spares/due') return json(data.sparesDue);
    if (path === '/api/auto-reach/installed-asset/' + id) return json(data.machine);
    if (path.startsWith('/api/auto-reach/customer360')) return json(data.customer360);
    if (/^\/api\/auto-reach\/enquiry\/[0-9a-f-]{36}\/detail/.test(path)) return json(data.enquiry);
    if (path === '/api/auto-reach/contact') return json({ totalCount: 1, items: [data.contact] });
    if (path.startsWith('/api/auto-reach/inbox/conversations'))
      return json({ totalCount: 1, items: [data.conversation] });
    if (path.startsWith('/api/auto-reach/customer-account/tree')) return json([]);
    return json({ totalCount: 0, items: [] });
  });
  const page = await ctx.newPage();
  let found = 0;
  let note = '';
  try {
    await steps(page);
    await page.waitForSelector(selector, { state: 'attached', timeout: 15000 });
    found = await page.locator(selector).count();
    if (found > 0 && text) {
      await page.getByText(text).first().waitFor({ state: 'visible', timeout: 10000 });
    }
  } catch (e) {
    note = String(e.message).split('\n')[0].slice(0, 90);
    if (process.env.SHOTS)
      await page.screenshot({ path: join(process.env.SHOTS, label.replace(/\W+/g, '-') + '.png') });
  }
  results.push({ label, selector, ok: found > 0, note });
  await ctx.close();
}

const open = async (page, path) => {
  await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForTimeout(6000);
};

await check('Customer 360: at-risk card (crm -> communication)', 'ar-at-risk-card', (p) =>
  open(p, `/contacts/accounts/${id}/360`),
);
await check(
  'Customer 360: projects list (operations -> communication)',
  'ar-account-projects',
  async (p) => {
    await open(p, `/contacts/accounts/${id}/360`);
    await p
      .getByRole('button', { name: /^\s*Projects/i })
      .first()
      .click();
  },
);
await check(
  'Channels voice-agent page: dialog (voice -> communication)',
  'ar-voice-agent-dialog',
  (p) => open(p, `/channels/${id}/voice-agent`),
);
await check('Enquiry drawer: calls (voice -> crm)', 'ar-enquiry-calls', async (p) => {
  await open(p, `/enquiries/${id}`);
  await p.locator('ar-enquiry-drawer').getByText('Calls & tickets').first().click();
});
await check('Enquiry drawer: tickets (service -> crm)', 'ar-enquiry-tickets', async (p) => {
  await open(p, `/enquiries/${id}`);
  await p.locator('ar-enquiry-drawer').getByText('Calls & tickets').first().click();
});
await check(
  'Contacts list: re-order link dialog (service -> communication)',
  'ar-send-reorder-link',
  async (p) => {
    await open(p, '/contacts');
    // The grid fills its rows a while after the page opens.
    await p.getByText('Smoke Contact').first().waitFor({ state: 'visible', timeout: 60000 });
    await p.locator('button[title*="re-order link"]').first().click();
  },
  undefined,
  // Wide enough for the grid to draw its actions column (it draws only the columns in view).
  { width: 2400, height: 1000 },
);
await check('Inbox: call dialog (voice -> communication)', 'ar-call-dialog', async (p) => {
  await open(p, '/inbox');
  await p.getByText('Smoke Contact').first().click();
  await p.waitForTimeout(1500);
  await p.getByRole('button', { name: /Call/ }).first().click();
  await p
    .getByRole('menuitem', { name: /Phone call/ })
    .first()
    .click();
});

await check(
  'Vendor bill: special-price warning (accounting -> operations)',
  'ar-bill-spa-panel',
  (p) => open(p, `/purchasing/bills/${id}`),
  'Billed above the special price',
);
await check(
  'Spares page: re-order link dialog (service -> crm)',
  'ar-send-reorder-link',
  async (p) => {
    await open(p, '/spares');
    await p
      .getByRole('button', { name: /Re-order link/ })
      .first()
      .click();
  },
);

for (const [tab, selector] of [
  ['Overview', 'ar-machine-overview'],
  ['Live', 'ar-machine-live'],
  ['Documents', 'ar-machine-documents'],
  ['Timeline', 'ar-machine-timeline'],
])
  await check(
    `Machine page: ${tab.toLowerCase()} tab (digitaltwin -> crm)`,
    selector,
    async (p) => {
      await open(p, `/installed-base/${id}`);
      await p
        .getByRole('tab', { name: new RegExp('^\\s*' + tab) })
        .first()
        .click();
    },
  );

await browser.close();
for (const r of results)
  console.log(
    `${r.ok ? 'OK  ' : 'FAIL'} ${r.label}${r.ok ? '' : '  (' + (r.note || 'panel did not appear') + ')'}`,
  );
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} slot panels appeared.`);
process.exit(failed ? 1 : 0);
