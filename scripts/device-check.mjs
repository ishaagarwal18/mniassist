// Loads pages at phone, tablet and laptop sizes in a real browser engine and flags layout problems:
// sideways page scroll, elements wider than the screen, and dialogs whose footer falls off-screen.
// Saves a screenshot of every page × device to playwright-results/devices/.
//
//   npm run check:devices                         public pages only (no API needed)
//   E2E_USERNAME=… E2E_PASSWORD=… npm run check:devices -- --signed-in
//                                                 also signs in and checks the main app screens
//
// Only runs against a local app (default http://localhost:4200; set E2E_BASE_URL to change).
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, devices } from 'playwright';

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:4200';
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname))
  throw new Error('device-check only runs against a local app.');

const signedIn = process.argv.includes('--signed-in');
const out = path.resolve(process.env.E2E_RESULTS_DIR || 'playwright-results', 'devices');
await mkdir(out, { recursive: true });

const ONLY = (process.argv.find((a) => a.startsWith('--devices=')) || '')
  .slice(10)
  .split(',')
  .filter(Boolean);
const ALL_DEVICES = [
  { name: 'phone-se', ...devices['iPhone SE'] }, // 375 × 667, touch
  { name: 'phone-android', ...devices['Pixel 7'] }, // 412 × 915, touch
  { name: 'tablet', ...devices['iPad (gen 7)'] }, // 810 × 1080, touch
  { name: 'laptop', viewport: { width: 1100, height: 760 } }, // the 1024–1200 band
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
];

const DEVICES = ONLY.length ? ALL_DEVICES.filter((d) => ONLY.includes(d.name)) : ALL_DEVICES;

const PUBLIC = [
  '/welcome',
  '/login',
  '/signup',
  '/forgot-password',
  '/industries',
  '/industries/oems',
  '/roi',
  '/privacy',
];
const APP = [
  '/',
  '/inbox',
  '/contacts',
  '/quotations',
  '/sales/orders',
  '/sales/invoices',
  '/purchasing/bills',
  '/analytics/dashboards',
  '/documents',
  '/tasks',
  '/projects',
  '/settings',
  // New-document forms (the densest screens on a phone)
  '/sales/orders/new',
  '/sales/invoices/new',
  '/sales/challans/new',
  '/quotations/new',
  '/purchasing/orders/new',
  '/purchasing/bills/new',
  '/purchasing/grn/new',
  '/contacts/new',
];
/** Detail pages: open the first record linked from these lists. */
const DETAILS = ['/sales/orders', '/sales/invoices', '/quotations'];
/** Dialogs: on this page, press this button and check the open dialog (its footer must stay on screen). */
const DIALOGS = [{ route: '/tasks', open: /new task/i, name: 'new-task-dialog' }];

/** What's wrong with the layout on this screen, in words. */
async function layoutProblems(page) {
  return page.evaluate(() => {
    const problems = [];
    // A page that never rendered (app failed to start, API unreachable) must not pass as "clean".
    if ((document.body.innerText || '').trim().length < 40)
      return ['page is blank (the app did not render)'];
    const vw = document.documentElement.clientWidth;
    const sw = document.documentElement.scrollWidth;
    if (sw > vw + 1) problems.push(`page scrolls sideways (${sw}px content in ${vw}px)`);
    // Elements that stick out past the right edge. Only a real scroller (a table wrapper, a grid) narrower
    // than the page excuses them; the shell's content area (.shell__content) also scrolls sideways, so
    // anything too wide inside it is still a problem, and so is content cut off by overflow: hidden.
    const excused = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if ((o === 'auto' || o === 'scroll') && !p.classList.contains('shell__content')) {
          const r = p.getBoundingClientRect();
          if (r.right <= vw + 2) return true;
        }
      }
      return false;
    };
    const wide = [];
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || r.right <= vw + 2 || cs.position === 'fixed' || cs.visibility === 'hidden')
        continue;
      if (el.closest('.e-dialog, .e-popup, .e-headercontent, [aria-hidden="true"]') || excused(el))
        continue;
      // Report the outermost offender only: skip elements whose parent is also too wide.
      const pr = el.parentElement?.getBoundingClientRect();
      if (pr && pr.right > vw + 2 && el.parentElement !== document.body) continue;
      wide.push(
        `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''} (right ${Math.round(r.right)}px)`,
      );
      if (wide.length >= 4) break;
    }
    if (wide.length) problems.push(`wider than the screen: ${wide.join(', ')}`);
    // A grid with rows whose visible body is squeezed to nothing: the rows exist but can't be seen or tapped.
    for (const g of document.querySelectorAll('ejs-grid')) {
      const body = g.querySelector('.e-gridcontent .e-content');
      const row = g.querySelector('.e-row');
      const rowH = row ? row.getBoundingClientRect().height : 0;
      if (row && body && body.getBoundingClientRect().height < Math.min(rowH, 60) - 2) {
        problems.push(
          `grid rows hidden (grid body ${Math.round(body.getBoundingClientRect().height)}px tall)`,
        );
        break;
      }
    }
    const foot = document.querySelector('.e-dialog.e-popup-open .e-footer-content');
    if (foot) {
      const r = foot.getBoundingClientRect();
      if (r.bottom > window.innerHeight + 1)
        problems.push('open dialog footer is below the screen');
    }
    return problems;
  });
}

const browser = await chromium.launch({
  channel: process.env.E2E_BROWSER || (process.platform === 'win32' ? 'msedge' : undefined),
  headless: true,
});
const report = [];
for (const device of DEVICES) {
  const { name, ...options } = device;
  const context = await browser.newContext({
    ...options,
    ignoreHTTPSErrors: true,
    locale: 'en-US',
  });
  // A local build served on another port (e.g. 4301) is a different origin from the one the API allows.
  // Relay the API's responses through Playwright with a matching CORS header, so the app can start.
  const apiOrigin = process.env.E2E_API_ORIGIN || 'https://localhost:44320';
  const appOrigin = new URL(baseURL).origin;
  if (appOrigin !== 'https://localhost:4200') {
    const cors = {
      'access-control-allow-origin': appOrigin,
      'access-control-allow-credentials': 'true',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
    };
    await context.route(`${apiOrigin}/**`, async (route) => {
      if (route.request().method() === 'OPTIONS')
        return route.fulfill({ status: 204, headers: cors });
      const response = await route.fetch();
      return route.fulfill({ response, headers: { ...response.headers(), ...cors } });
    });
  }
  // First-visit screen tips (layout/screen-tip.logic.ts, ar.screenTips.<user>) cover the layout in
  // screenshots: report them as turned off in this test browser only.
  await context.addInitScript(() => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      return String(key).startsWith('ar.screenTips.')
        ? JSON.stringify({ off: true, seen: [] })
        : get.call(this, key);
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const pages = [...PUBLIC];
  if (signedIn) {
    if (!process.env.E2E_USERNAME || !process.env.E2E_PASSWORD)
      throw new Error('--signed-in needs E2E_USERNAME and E2E_PASSWORD set privately.');
    // A local API can be slow after many sign-ins in a row: allow 2 minutes, and one retry.
    for (let attempt = 1; ; attempt++) {
      try {
        await page.goto(baseURL + '/login');
        await page.locator('input[name="username"]').fill(process.env.E2E_USERNAME);
        await page.locator('input[name="password"]').fill(process.env.E2E_PASSWORD);
        await page.locator('form button[type="submit"]').click();
        await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 120000 });
        break;
      } catch (e) {
        if (attempt >= 2) throw e;
      }
    }
    pages.push(...APP);
  }
  for (const route of pages) {
    const entry = { device: name, route, problems: [] };
    try {
      await page.goto(baseURL + route, { waitUntil: 'networkidle', timeout: 45000 });
      await page.waitForTimeout(600); // let grids and fonts settle
      entry.problems = await layoutProblems(page);
      const file = `${name}${route.replace(/[/:]+/g, '_') || '_home'}.png`;
      await page.screenshot({ path: path.join(out, file), fullPage: false });
      entry.screenshot = file;
    } catch (e) {
      entry.problems.push(`did not load: ${String(e.message).split('\n')[0]}`);
    }
    report.push(entry);
    console.log(
      `${entry.problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(14)} ${route}${entry.problems.length ? '  — ' + entry.problems.join('; ') : ''}`,
    );
  }
  if (signedIn) {
    for (const list of DETAILS) {
      const entry = { device: name, route: `${list}/<first>`, problems: [] };
      try {
        await page.goto(baseURL + list, { waitUntil: 'networkidle', timeout: 45000 });
        // A record link if the list has one, else the first grid row (lists that open on a row click).
        const link = page
          .locator(`.e-row a[href^="${list}/"], .e-row .e-rowcell`)
          .filter({ visible: true })
          .first();
        if (!(await link.count())) {
          console.log(`skip ${name.padEnd(14)} ${list}/<first>  — no records to open`);
          continue;
        }
        await link.click();
        await page.waitForURL((u) => u.pathname !== list, { timeout: 15000 }).catch(() => {});
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(600);
        entry.route = new URL(page.url()).pathname;
        entry.problems = await layoutProblems(page);
        const file = `${name}${list.replace(/[/:]+/g, '_')}_detail.png`;
        await page.screenshot({ path: path.join(out, file) });
        entry.screenshot = file;
      } catch (e) {
        entry.problems.push(`did not load: ${String(e.message).split('\n')[0]}`);
      }
      report.push(entry);
      console.log(
        `${entry.problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(14)} ${entry.route}${entry.problems.length ? '  — ' + entry.problems.join('; ') : ''}`,
      );
    }
    for (const d of DIALOGS) {
      const entry = { device: name, route: `${d.route} (${d.name})`, problems: [] };
      try {
        await page.goto(baseURL + d.route, { waitUntil: 'networkidle', timeout: 45000 });
        // The button by its visible name: on phones the header moves its actions into a menu.
        await page.getByRole('button', { name: d.open }).filter({ visible: true }).first().click();
        await page.locator('.e-dialog.e-popup-open').first().waitFor({ timeout: 15000 });
        await page.waitForTimeout(600);
        entry.problems = await layoutProblems(page);
        const box = await page.locator('.e-dialog.e-popup-open').first().boundingBox();
        const vp = page.viewportSize();
        if (box && vp && (box.x < -1 || box.x + box.width > vp.width + 1))
          entry.problems.push('dialog is wider than the screen');
        const file = `${name}_${d.name}.png`;
        await page.screenshot({ path: path.join(out, file) });
        entry.screenshot = file;
      } catch (e) {
        entry.problems.push(`did not open: ${String(e.message).split('\n')[0]}`);
      }
      report.push(entry);
      console.log(
        `${entry.problems.length ? 'FAIL' : 'ok  '} ${name.padEnd(14)} ${entry.route}${entry.problems.length ? '  — ' + entry.problems.join('; ') : ''}`,
      );
    }
  }
  await context.close();
}
await browser.close();
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
const failed = report.filter((r) => r.problems.length);
console.log(
  `\n${report.length - failed.length}/${report.length} page × device checks clean. Screenshots: ${out}`,
);
process.exit(failed.length ? 1 : 0);
