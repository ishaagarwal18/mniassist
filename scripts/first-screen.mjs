// The first screen of the home page and the /solutions pages: header, headline, summary and buttons,
// carried in the page's HTML so that a visitor can read and use it while the app is still starting.
// write-page-previews.mjs adds it after the build; ArLanding and ArSolutionPage remove it once the real
// page has drawn.
//
// index.html is also what the server answers for every app address, so the screen is a <template> that a
// small script shows only at its own address on the platform's own domains (never on a reseller's).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOLUTION_PAGES } from '../libs/onboarding/landing/solution-content.ts';

/** Where each text must also appear, so the first screen cannot drift from the real page. */
const SOURCE = 'libs/onboarding/landing/landing.html';

const ENVIRONMENTS = {
  staging: 'src/environments/environment.staging.ts',
  development: 'src/environments/environment.development.ts',
};

// The same link as salesChatUrl and SALES_GREETING in libs/onboarding/landing/sales-chat.ts.
function chatUrl(root, configuration) {
  const file = ENVIRONMENTS[configuration] ?? 'src/environments/environment.ts';
  const number = /salesWhatsApp:\s*'([^']*)'/.exec(readFileSync(join(root, file), 'utf8'))?.[1];
  const digits = (number ?? '').replace(/[\s\-().+]/g, '');
  const greeting = readFileSync(join(root, 'libs/onboarding/landing/sales-chat.ts'), 'utf8').match(
    /SALES_GREETING = '([^']*)'/,
  )?.[1];
  if (!greeting) throw new Error('sales-chat.ts has no SALES_GREETING');
  return /^\d{10,15}$/.test(digits)
    ? `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`
    : null;
}

// Sizes and colours follow the hero in libs/onboarding/landing/*.scss; compare screenshots after
// changing either.
const CSS = `
#ar-first{min-height:100vh;background:#07111f;color:#fff;font:400 13px/1.5 'MNI Inter',Inter,system-ui,-apple-system,'Segoe UI',sans-serif;text-align:left}
#ar-first *{box-sizing:border-box;margin:0}
#ar-first a{text-decoration:none;color:#fff}
#ar-first a:focus-visible{outline:2px solid #67e8f9;outline-offset:3px}
#ar-first .w{max-width:1280px;margin:0 auto;padding:0 clamp(20px,5vw,64px)}
#ar-first header{height:77px;background:#081424;border-bottom:1px solid #20395b}
#ar-first header .w{display:flex;align-items:center;gap:8px;height:76px}
#ar-first .brand{display:flex;align-items:center;gap:10px;margin-right:auto;font-weight:700;font-size:16px;letter-spacing:-.02em}
#ar-first .mark{display:grid;place-items:center;width:47px;height:34px;background:#fff;border-radius:7px}
#ar-first .mark img{height:26px;width:auto;display:block}
#ar-first .btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:0 16px;border:1px solid transparent;border-radius:999px;font-size:14px;font-weight:600;color:#dae9f3}
#ar-first .primary{background:linear-gradient(100deg,#2563eb,#0891b2);color:#fff}
#ar-first .hero{padding:clamp(56px,7vw,104px) 0;background:radial-gradient(circle at 80% 30%,rgba(6,182,212,.2),transparent 45%),radial-gradient(circle at 12% 70%,rgba(37,99,235,.26),transparent 50%),#07111f}
#ar-first .eyebrow{display:inline-flex;padding:9px 15px;margin-bottom:22px;border:1px solid rgba(6,182,212,.35);border-radius:999px;background:rgba(6,182,212,.12);color:#67e8f9;font-size:13.12px;font-weight:650;line-height:16px}
#ar-first .copy{width:calc((100% - clamp(24px,4vw,64px)) / 2)}
#ar-first h1{max-width:19ch;font-size:clamp(2.2rem,3.5vw,3.35rem);font-weight:800;line-height:1.08;letter-spacing:-.03em}
#ar-first .lede{max-width:48ch;margin-top:18px;color:#cbd5e1;font-size:clamp(1rem,1.5vw,1.2rem);line-height:1.7}
#ar-first .cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
#ar-first .cta .btn{min-height:48px;padding:0 22px;color:#fff}
#ar-first .light{border-color:rgba(103,232,249,.35)}
#ar-first .note{margin-top:22px;color:#94a3b8;font-size:.85rem;font-weight:700;line-height:1.5}
:is(html[lang=hi],html[lang=mr],html[lang=gu]) #ar-first h1{line-height:1.35;letter-spacing:0}
@media (max-width:1024px){#ar-first .copy{width:100%}#ar-first .lede{margin-top:14px}#ar-first .hero{padding:56px 0}}
@media (max-width:959px){#ar-first header .signup{display:none}#ar-first header .w{padding-right:calc(clamp(20px,5vw,64px) + 52px)}}
@media (max-width:720px){#ar-first header .btn{display:none}#ar-first h1{font-size:clamp(2.2rem,6.5vw,34px)}#ar-first .cta{flex-direction:column}}
`;

// Runs as the page is read, before the app's code has arrived. texts is null for an English-only page.
const script = (path, texts) => `
(function () {
  try {
    if ((location.pathname.replace(/\\/+$/, '') || '/') !== '${path}') return;
    if (!/(^|\\.)mniassist\\.com$|^localhost$|^127\\.0\\.0\\.1$/.test(location.hostname)) return;
    var texts = ${JSON.stringify(texts).replace(/</g, '\\u003c')};
    // Campaign tags, as core/util/attribution.ts keeps them: a button here can be used before the app runs.
    try {
      var query = new URLSearchParams(location.search);
      var found = {};
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid']
        .forEach(function (name) {
          var value = (query.get(name) || '').trim().slice(0, 256);
          if (value) found[name.replace(/_(.)/, function (_, c) { return c.toUpperCase(); })] = value;
        });
      if (Object.keys(found).length) {
        found.landingPage = '${path}';
        found.visitedAt = new Date().toISOString();
        localStorage.setItem('ar.attribution', JSON.stringify(found));
      }
    } catch (e) {}
    var screen = document.getElementById('ar-first-template').content.cloneNode(true);
    if (texts) {
      var language = 'en';
      try {
        language = String(JSON.parse(localStorage.getItem('abpSession')).language).split('-')[0];
      } catch (e) {}
      if (!texts[language]) language = 'en';
      screen.querySelectorAll('[data-t]').forEach(function (el) {
        el.textContent = texts[language][el.getAttribute('data-t')];
      });
      document.documentElement.lang = language;
    }
    document.documentElement.classList.add('ar-first-shown');
    var app = document.querySelector('app-root');
    app.parentNode.insertBefore(screen, app);
  } catch (e) {}
})();
`;

const wrap = (html, path, texts) =>
  `<!--first-screen--><template id="ar-first-template">${html}</template>` +
  `<script>${script(path, texts)}</script><!--/first-screen-->`;

const BRAND =
  `<a class="brand" href="/"><span class="mark"><img src="/brand/mni-assist-logo.png" alt=""></span>` +
  `<span translate="no">MNI Assist</span></a>`;

// Follows the header of public-frame.ts and the top of solution-page.ts.
const SOLUTION_CSS = `
#ar-first{min-height:100vh;background:var(--ar-bg-50,#f9fafb);color:var(--ar-ink-500,#475467);font:400 13px/1.6 var(--ar-font-sans,system-ui,sans-serif);text-align:left}
#ar-first *{box-sizing:border-box;margin:0}
#ar-first a{text-decoration:none}
#ar-first a:focus-visible{outline:2px solid #2563eb;outline-offset:2px}
#ar-first header{height:61px;background:rgba(6,11,28,.85);border-bottom:1px solid rgba(59,130,246,.14)}
#ar-first header .w{max-width:1120px;margin:0 auto;padding:0 20px;display:flex;align-items:center;gap:8px;height:60px}
#ar-first .brand{display:flex;align-items:center;gap:10px;margin-right:16px;color:#fff;font-weight:700;font-size:16px}
#ar-first .mark{display:grid;place-items:center;width:47px;height:34px;background:#fff;border-radius:7px}
#ar-first .mark img{height:26px;width:auto;display:block}
#ar-first nav{display:flex;gap:4px;margin-right:auto}
#ar-first nav a{padding:6px 12px;color:#cbd5e1;font-weight:500;white-space:nowrap}
#ar-first .nb{display:inline-flex;align-items:center;height:36px;padding:0 16px;border-radius:7px;color:#cbd5e1;font-weight:600;white-space:nowrap}
#ar-first .nb.signup{background:linear-gradient(180deg,#2563eb,#1d4ed8);color:#fff}
#ar-first main{max-width:1120px;margin:0 auto;padding:32px 20px 48px}
#ar-first article{max-width:960px;margin:0 auto;padding:48px 20px 64px}
#ar-first h1{margin-bottom:16px;color:var(--ar-ink-900,#17202a);font-size:clamp(30px,5vw,48px);line-height:1.15}
#ar-first .lede{max-width:60ch;font-size:var(--ar-fs-lg,16px)}
#ar-first .cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}
#ar-first .btn{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border:1px solid var(--ar-line-strong,#d0d5dd);border-radius:var(--ar-radius-card,10px);color:var(--ar-ink-900,#17202a);font-weight:600}
#ar-first .primary{border-color:var(--ar-primary,#1769ff);background:var(--ar-primary,#1769ff);color:var(--ar-surface,#fff)}
@media (max-width:959px){#ar-first nav,#ar-first .nb.signup{display:none}#ar-first .brand{margin-right:auto}#ar-first header .w{padding-right:64px}}
`;

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The first screen of one /solutions page, to put straight after <app-root></app-root>. */
export function solutionScreen(root, configuration, slug) {
  const { headline, lead } = SOLUTION_PAGES[slug] ?? {};
  if (!headline) throw new Error(`solution-content.ts has no page ${slug}`);
  const file = ENVIRONMENTS[configuration] ?? 'src/environments/environment.ts';
  const demo = /demoFormCode:\s*'([^']*)'/
    .exec(readFileSync(join(root, file), 'utf8'))?.[1]
    ?.trim();

  // The words that are written here and on the real page, so a change there cannot be missed.
  const source = (name) =>
    readFileSync(join(root, 'libs/onboarding/landing', name), 'utf8').replace(/\s+/g, ' ');
  const frame = source('public-frame.ts');
  const page = source('solution-page.ts');
  const industries = [
    ['system-integrators', 'System integrators'],
    ['oems', 'Machine OEMs'],
    ['distributors', 'Distributors and dealers'],
  ];
  const drifted = [
    ...['ROI calculator', 'Log in', 'Create a workspace', ...industries.map(([, l]) => l)].filter(
      (text) => !frame.includes(text),
    ),
    ...['Start a 14-day free trial', 'Talk to us on WhatsApp', 'Book a demo'].filter(
      (text) => !page.includes(text),
    ),
  ];
  if (drifted.length) throw new Error(`solution first screen differs: ${drifted.join(', ')}`);

  const chat = chatUrl(root, configuration);
  const links = industries
    .map(([id, label]) => `<a href="/industries/${id}">${label}</a>`)
    .join('');
  const html =
    `<div id="ar-first"><style>${SOLUTION_CSS}</style>` +
    `<header><div class="w">${BRAND}<nav><a href="/roi">ROI calculator</a>${links}</nav>` +
    `<a class="nb" href="/login">Log in</a><a class="nb signup" href="/signup">Create a workspace</a>` +
    `</div></header><main><article><h1>${escape(headline)}</h1><p class="lede">${escape(lead)}</p>` +
    `<div class="cta"><a class="btn primary" href="/signup">Start a 14-day free trial</a>` +
    (chat
      ? `<a class="btn" href="${chat}" target="_blank" rel="noopener">Talk to us on WhatsApp</a>`
      : '') +
    (demo ? `<a class="btn" href="/f/${encodeURIComponent(demo)}">Book a demo</a>` : '') +
    `</div></article></main></div>`;
  return wrap(html, `/solutions/${slug}`, null);
}

/** The home page's template and script, to put straight after <app-root></app-root>. */
export function firstScreen(root, configuration) {
  const texts = JSON.parse(readFileSync(join(root, 'src/app/first-screen.json'), 'utf8'));
  const page = readFileSync(join(root, SOURCE), 'utf8').replace(/\s+/g, ' ');
  const keys = Object.keys(texts.en);
  const drifted = keys.filter((key) => !page.includes(texts.en[key]));
  if (drifted.length) {
    throw new Error(`first-screen.json differs from ${SOURCE}: ${drifted.join(', ')}`);
  }
  for (const [language, set] of Object.entries(texts)) {
    const missing = keys.filter((key) => !set[key]);
    if (missing.length) throw new Error(`first-screen.json ${language} lacks ${missing}`);
  }

  const chat = chatUrl(root, configuration);
  const chatLink = (classes, key) =>
    chat
      ? `<a class="btn ${classes}" href="${chat}" target="_blank" rel="noopener" data-t="${key}"></a>`
      : '';
  const html =
    `<div id="ar-first"><style>${CSS}</style>` +
    `<header><div class="w">${BRAND}` +
    chatLink('', 'talk') +
    `<a class="btn" href="/login" data-t="login"></a>` +
    `<a class="btn primary signup" href="/signup" data-t="signup"></a></div></header>` +
    `<div class="hero"><div class="w"><div class="copy">` +
    `<p class="eyebrow" data-t="eyebrow"></p><h1 data-t="headline"></h1>` +
    `<p class="lede" data-t="summary"></p>` +
    `<div class="cta"><a class="btn primary" href="/signup" data-t="signup"></a>` +
    chatLink('light', 'chat') +
    `</div><p class="note" data-t="trial"></p></div></div></div></div>`;
  return wrap(html, '/', texts);
}
