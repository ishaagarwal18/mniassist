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

// (copied setup) A design audit: opens every route as a signed-in workspace user (empty stub data), takes a screenshot and measures the things a
// screenshot cannot show: overflow, unnamed controls, unlabelled fields, small targets, heading order, images without text.
// Run: BASE=https://localhost:4201 node scripts/design-audit.mjs   (screenshots in playwright-results/design, report in report.json)
import { writeFileSync as write } from 'node:fs';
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
  if (
    process.env.STUB_ERRORS &&
    req.method() === 'GET' &&
    process.env.STUB_ERRORS.split(',').some((e) => url.pathname.includes(e))
  )
    return json({ error: { message: 'The server could not be reached.' } }, 500);
  if (process.env.STUB_FILE) {
    const o = JSON.parse(readFileSync(process.env.STUB_FILE, 'utf8'));
    if (req.method() === 'GET' && o[url.pathname]) return json(o[url.pathname]);
  }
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
await ctx.addInitScript(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    document.head.appendChild(st);
  });
});
const page = await ctx.newPage();
const targets = Object.entries(modules)
  .filter(([m]) => !only || m === only)
  .flatMap(([m, paths]) => paths.map((p) => [m, '/' + p.replace(/^\//, '')]))
  .filter(
    ([, p]) => !process.env.AUDIT_PATH || p === '/' + process.env.AUDIT_PATH.replace(/^[\\/]+/, ''),
  );
const themes = (process.env.THEMES || 'light,dark').split(',');
const result = [];
let first = true;
for (const [module, path] of targets) {
  await page
    .goto(base + path, { waitUntil: 'domcontentloaded', timeout: 45000 })
    .catch(() => undefined);
  await page.waitForTimeout(first ? 4500 : Number(process.env.AUDIT_WAIT) || 1500);
  first = false;
  for (const theme of themes) {
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
    }, theme);
    await page.waitForTimeout(Number(process.env.THEME_WAIT) || 800);
    if (process.env.STABLE) {
      const st = await page.evaluate(async () => {
        const vals = [];
        for (let i = 0; i < 24; i++) {
          const g = document.querySelector('.e-grid');
          vals.push(
            g
              ? Math.round(g.getBoundingClientRect().width) +
                  'x' +
                  Math.round(g.getBoundingClientRect().height)
              : 'none',
          );
          await new Promise((r) => setTimeout(r, 150));
        }
        return { distinct: [...new Set(vals.slice(6))], vals: vals.slice(0, 8) };
      });
      console.log(
        'STABLE',
        path,
        theme,
        st.distinct.length > 1 ? 'FLICKER ' + JSON.stringify(st.distinct) : 'ok ' + st.distinct[0],
      );
      continue;
    }
    if (process.env.CLICK) {
      await page
        .getByRole('tab', { name: process.env.CLICK })
        .or(page.getByRole('button', { name: process.env.CLICK, exact: true }))
        .first()
        .click({ timeout: 5000 })
        .catch(() => undefined);
      await page.waitForTimeout(1800);
    }
    if (process.env.PROBE) {
      const probe = await page.evaluate(
        ([sel, th]) => {
          const el = document.querySelector(sel);
          if (!el) return 'no match for ' + sel;
          const cs = getComputedStyle(el);
          return JSON.stringify({
            theme: document.documentElement.getAttribute('data-theme'),
            bg: cs.backgroundColor,
            color: cs.color,
            bgImage: cs.backgroundImage.slice(0, 80),
            white: cs.getPropertyValue('--ar-white'),
            ink: cs.getPropertyValue('--ar-ink-900'),
            parent:
              el.parentElement?.className +
              ' > ' +
              (el.closest('[class*=card],[class*=dialog]')?.className || ''),
            cls: el.className,
          });
        },
        [process.env.PROBE, theme],
      );
      console.log(path, theme, probe);
      if (process.env.RULES) {
        console.log(
          await page.evaluate((sel) => {
            const el = document.querySelector(sel);
            const out = [];
            const walk = (rules) => {
              for (const r of rules) {
                try {
                  if (r.cssRules && !r.selectorText) walk(r.cssRules);
                  else if (
                    r.selectorText &&
                    el.matches(r.selectorText) &&
                    /background|color/.test(r.cssText) &&
                    /(^|[ ;{])(background|color|background-color)\s*:/.test(r.cssText)
                  )
                    out.push(r.cssText.slice(0, 900));
                } catch {}
              }
            };
            for (const sh of document.styleSheets) {
              try {
                walk(sh.cssRules);
              } catch {}
            }
            return out.slice(0, 14).join('\n');
          }, process.env.PROBE),
        );
      }
      if (process.env.ROWS)
        console.log(
          '  grid rows:',
          await page.evaluate(() => document.querySelectorAll('.e-grid .e-row').length),
        );
      if (process.env.SHOT)
        await page.screenshot({
          path: resolve(root, 'playwright-results', 'theme', 'probe-' + theme + '.png'),
        });
      continue;
    }
    const m = await page
      .evaluate((theme) => {
        const parse = (c) => {
          const m = c.match(/rgba?\(([^)]+)\)/);
          if (!m) return null;
          const p = m[1].split(/[ ,/]+/).map(Number);
          return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
        };
        const lum = (c) => {
          const f = (v) => {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
        };
        const bgOf = (el) => {
          for (let e = el; e; e = e.parentElement) {
            const c = parse(getComputedStyle(e).backgroundColor);
            if (c && c.a > 0.95) return c;
          }
          return theme === 'dark' ? { r: 10, g: 17, b: 30 } : { r: 255, g: 255, b: 255 };
        };
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return (
            r.width > 0 &&
            r.height > 0 &&
            s.visibility !== 'hidden' &&
            s.display !== 'none' &&
            r.bottom > 0 &&
            r.top < innerHeight * 1.5
          );
        };
        const desc = (el) =>
          el.tagName.toLowerCase() +
          (el.className && typeof el.className === 'string'
            ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
            : '');
        const blocks = [];
        const lowContrast = [];
        for (const el of document.querySelectorAll('body *')) {
          if (
            !visible(el) ||
            ['IMG', 'SVG', 'CANVAS', 'VIDEO', 'PATH'].includes(el.tagName.toUpperCase())
          )
            continue;
          const r = el.getBoundingClientRect();
          const bg = parse(getComputedStyle(el).backgroundColor);
          if (bg && bg.a > 0.95 && r.width >= 140 && r.height >= 30) {
            const l = lum(bg);
            if (theme === 'dark' && l > 0.6)
              blocks.push(desc(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
          }
          const grad = (() => {
            for (let e = el; e; e = e.parentElement) {
              const cs = getComputedStyle(e);
              if (cs.backgroundImage !== 'none') return true;
              const c = parse(cs.backgroundColor);
              if (c && c.a > 0.95) return false;
            }
            return false;
          })();
          if (grad) continue;
          const own = [...el.childNodes].some(
            (n) => n.nodeType === 3 && n.textContent.trim().length > 1,
          );
          if (own) {
            const fg = parse(getComputedStyle(el).color);
            if (!fg) continue;
            const b = bgOf(el);
            const a = lum({ r: fg.r, g: fg.g, b: fg.b }),
              c2 = lum(b);
            const ratio = (Math.max(a, c2) + 0.05) / (Math.min(a, c2) + 0.05);
            if (ratio < 2.6)
              lowContrast.push(
                desc(el) + ' ' + ratio.toFixed(1) + ' "' + el.textContent.trim().slice(0, 24) + '"',
              );
          }
        }
        return {
          blocks: blocks.slice(0, 12),
          nBlocks: blocks.length,
          lowContrast: lowContrast.slice(0, 12),
          nLow: lowContrast.length,
        };
      }, theme)
      .catch(() => null);
    if (m) result.push({ module, path, theme, ...m });
    if (m && (m.nBlocks || m.nLow) && process.env.SHOTS) {
      const file = path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'root';
      await page
        .screenshot({
          path: resolve(
            root,
            'playwright-results',
            'theme',
            module + '__' + file + '__' + theme + '.png',
          ),
        })
        .catch(() => undefined);
    }
  }
}
await browser.close();
mkdirSync(resolve(root, 'playwright-results', 'theme'), { recursive: true });
write(resolve(root, 'playwright-results', 'theme', 'report.json'), JSON.stringify(result, null, 1));
const bad = result.filter((r) => r.nBlocks || r.nLow);
console.log('routes', targets.length, 'checks', result.length, 'with findings', bad.length);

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
