// How long a visitor waits on the public pages. Loads each page several times in Edge and prints the
// middle (median) time, on a simulated slow phone and unslowed.
//
//   npm run speed:check
//   npm run speed:check -- https://staging.mniassist.com / /roi
//
// "headline" is when a heading can be read; "app" is when the app has drawn the page (they differ on the
// home page, which carries a first screen in its HTML). Simulations swing between runs: compare medians.
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const base = args.find((a) => /^https?:/.test(a)) ?? 'https://mniassist.com';
const paths = args.filter((a) => a.startsWith('/'));
const RUNS = Number(process.env.RUNS) || 5;

const profiles = [
  { name: 'slow phone', cpu: 4, network: { latency: 150, down: 1.6e6 / 8, up: 750e3 / 8 } },
  { name: 'unslowed phone', cpu: 1 },
];

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;

const browser = await chromium.launch({ channel: 'msedge' });
for (const path of paths.length
  ? paths
  : ['/', '/solutions/amc-renewals', '/industries/oems', '/roi']) {
  for (const profile of profiles) {
    const headline = [];
    const app = [];
    for (let run = 0; run < RUNS; run++) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      if (profile.network) {
        await session.send('Network.enable');
        await session.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: profile.network.latency,
          downloadThroughput: profile.network.down,
          uploadThroughput: profile.network.up,
        });
      }
      await session.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
      const started = Date.now();
      const since = () => Date.now() - started;
      await page.goto(base + path, { waitUntil: 'commit', timeout: 120_000 });
      await Promise.all([
        page
          .locator('h1:visible')
          .first()
          .waitFor({ timeout: 120_000 })
          .then(() => headline.push(since())),
        page
          .locator('app-root h1')
          .first()
          .waitFor({ timeout: 120_000 })
          .then(() => app.push(since())),
      ]);
      await context.close();
    }
    console.log(
      `${path.padEnd(28)} ${profile.name.padEnd(15)} headline ${seconds(median(headline)).padStart(7)}` +
        `   app ${seconds(median(app)).padStart(7)}   (${RUNS} loads)`,
    );
  }
}
await browser.close();
