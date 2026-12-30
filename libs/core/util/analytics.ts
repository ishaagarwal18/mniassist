/**
 * Google Analytics and Google Ads for the marketing pages, loaded only after the visitor accepts.
 * Signed-in screens and customers' pay, signing and form links are never measured: their addresses
 * hold record IDs and tokens. The IDs are in the environment; while blank, nothing shows or loads.
 *
 * In GA4, turn off "Page changes based on browser history events" (data stream → Enhanced
 * measurement): page views are sent from here, with the address cleaned.
 */
import { signal } from '@angular/core';
import { environment } from '@env/environment';
import { PUBLIC_PAGE } from './attribution';

export interface AnalyticsSettings {
  /** GA4 measurement ID, G-XXXXXXXXXX. */
  gaMeasurementId: string;
  /** Google Ads tag ID, AW-XXXXXXXXXX, and the label of its sign-up conversion. Both optional. */
  googleAdsId: string;
  googleAdsSignupLabel: string;
  /** Host names to measure, so reseller domains and test copies are left out. */
  hosts: string[];
}

export type Consent = 'granted' | 'denied' | null;

type TagWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } & Record<
    string,
    unknown
  >;

const KEY = 'ar.analytics-consent';
const CAMPAIGN_PARAM = /^(utm_[a-z]+|gclid|gbraid|wbraid)$/i;
const LEGAL_PAGE = /^\/(privacy|terms)\/?$/i;
const settings: AnalyticsSettings | undefined = (environment as { analytics?: AnalyticsSettings })
  .analytics;

export const analyticsConsent = signal<Consent>(readConsent());

export function analyticsConfigured(s = settings, host = window.location.hostname): boolean {
  return !!s && /^G-[A-Z0-9]+$/i.test(s.gaMeasurementId) && s.hosts.includes(host);
}

export function isMeasuredPage(path: string): boolean {
  return PUBLIC_PAGE.test(path) || LEGAL_PAGE.test(path);
}

/** The address as it is reported: campaign tags kept, every other query value and the fragment dropped. */
export function measuredAddress(url: string, origin = window.location.origin): string {
  const { pathname, searchParams } = new URL(url, origin);
  const kept = new URLSearchParams([...searchParams].filter(([k]) => CAMPAIGN_PARAM.test(k)));
  const query = kept.toString();
  return origin + pathname + (query ? `?${query}` : '');
}

function readConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(value: Consent): void {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the choice lasts for this visit.
  }
  analyticsConsent.set(value);
}

let loaded = false;

/** Call as a navigation starts: switches the tags off before the address of a private page appears. */
export function stopOutsideMarketing(url: string, s = settings): void {
  if (!s || !analyticsConfigured(s) || isMeasuredPage(url.split(/[?#]/)[0])) return;
  (window as unknown as TagWindow)[`ga-disable-${s.gaMeasurementId}`] = true;
}

/** Call on every navigation and consent change. Loads the tags once, and switches them off elsewhere. */
export function measurePage(url: string, s = settings): void {
  if (!s || !analyticsConfigured(s)) return;
  const w = window as unknown as TagWindow;
  const address = measuredAddress(url);
  const on = analyticsConsent() === 'granted' && isMeasuredPage(new URL(address).pathname);
  // Google's own switch: nothing is sent for this ID while it is true.
  w[`ga-disable-${s.gaMeasurementId}`] = !on;
  if (!on) return;
  if (!loaded) load(w, s);
  w.gtag!('set', { page_location: address, page_referrer: referrer() });
  w.gtag!('event', 'page_view', { page_title: document.title });
}

function referrer(): string {
  try {
    return document.referrer ? new URL(document.referrer).origin + '/' : '';
  } catch {
    return '';
  }
}

function load(w: TagWindow, s: AnalyticsSettings): void {
  loaded = true;
  w.dataLayer ??= [];
  // gtag.js reads the `arguments` object itself, not an array of them.
  w.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag('js', new Date());
  const address = measuredAddress(window.location.href);
  const config = { send_page_view: false, page_location: address, page_referrer: referrer() };
  w.gtag('config', s.gaMeasurementId, config);
  if (s.googleAdsId) w.gtag('config', s.googleAdsId, config);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(s.gaMeasurementId)}`;
  document.head.appendChild(script);
  document.addEventListener('click', trackClick);
}

/** WhatsApp, sign-up and demo links, wherever they are on a marketing page. */
function trackClick(event: Event): void {
  const link = (event.target as Element | null)?.closest?.('a');
  if (!link?.href) return;
  const { hostname, origin, pathname } = new URL(link.href, window.location.origin);
  if (hostname === 'wa.me') trackEvent('whatsapp_click');
  else if (origin === window.location.origin && pathname === '/signup') trackEvent('signup_click');
  else if (origin === window.location.origin && pathname.startsWith('/f/')) trackEvent('demo_click');
}

/** A conversion event. Does nothing unless the visitor accepted and the tags are loaded. */
export function trackEvent(name: string, params: Record<string, string> = {}): void {
  if (!loaded || analyticsConsent() !== 'granted') return;
  (window as unknown as TagWindow).gtag!('event', name, params);
}

/** A workspace was created: GA4's sign_up, and the Google Ads conversion where one is set. */
export function trackSignup(s = settings): void {
  trackEvent('sign_up');
  if (s?.googleAdsId && s.googleAdsSignupLabel) {
    trackEvent('conversion', { send_to: `${s.googleAdsId}/${s.googleAdsSignupLabel}` });
  }
}
