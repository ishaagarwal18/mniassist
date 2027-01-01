// The home page's first screen: header, headline, summary and buttons, carried in index.html so that a
// visitor can read and use the page while the app is still starting. write-page-previews.mjs adds it after
// the build; ArLanding removes it once the real page has drawn.
//
// index.html is also what the server answers for every app address, so the screen is a <template> that a
// small script shows only at "/" on the platform's own domains (never on a reseller's).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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

// Runs as the page is read, before the app's code has arrived.
const script = (texts) => `
(function () {
  try {
    if (location.pathname !== '/') return;
    if (!/(^|\\.)mniassist\\.com$|^localhost$|^127\\.0\\.0\\.1$/.test(location.hostname)) return;
    var texts = ${JSON.stringify(texts).replace(/</g, '\\u003c')};
    var language = 'en';
    try {
      language = String(JSON.parse(localStorage.getItem('abpSession')).language).split('-')[0];
    } catch (e) {}
    if (!texts[language]) language = 'en';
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
        found.landingPage = '/';
        found.visitedAt = new Date().toISOString();
        localStorage.setItem('ar.attribution', JSON.stringify(found));
      }
    } catch (e) {}
    var screen = document.getElementById('ar-first-template').content.cloneNode(true);
    screen.querySelectorAll('[data-t]').forEach(function (el) {
      el.textContent = texts[language][el.getAttribute('data-t')];
    });
    document.documentElement.lang = language;
    document.documentElement.classList.add('ar-first-shown');
    var app = document.querySelector('app-root');
    app.parentNode.insertBefore(screen, app);
  } catch (e) {}
})();
`;

/** The template and script to put straight after <app-root></app-root>. */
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
    `<template id="ar-first-template"><div id="ar-first"><style>${CSS}</style>` +
    `<header><div class="w"><a class="brand" href="/"><span class="mark"><img src="brand/mni-assist-logo.png" alt=""></span>` +
    `<span translate="no">MNI Assist</span></a>` +
    chatLink('', 'talk') +
    `<a class="btn" href="/login" data-t="login"></a>` +
    `<a class="btn primary signup" href="/signup" data-t="signup"></a></div></header>` +
    `<div class="hero"><div class="w"><div class="copy">` +
    `<p class="eyebrow" data-t="eyebrow"></p><h1 data-t="headline"></h1>` +
    `<p class="lede" data-t="summary"></p>` +
    `<div class="cta"><a class="btn primary" href="/signup" data-t="signup"></a>` +
    chatLink('light', 'chat') +
    `</div><p class="note" data-t="trial"></p></div></div></div></div></template>`;
  return `<!--first-screen-->${html}<script>${script(texts)}</script><!--/first-screen-->`;
}
