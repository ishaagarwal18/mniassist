import { afterEach, describe, expect, it } from 'vitest';
import {
  analyticsConfigured,
  isMeasuredPage,
  measurePage,
  measuredAddress,
  setConsent,
} from './analytics';

const settings = {
  gaMeasurementId: 'G-TEST123',
  googleAdsId: '',
  googleAdsSignupLabel: '',
  hosts: [window.location.hostname],
};
const tag = () => document.head.querySelector('script[src*="googletagmanager"]');

describe('analytics', () => {
  afterEach(() => setConsent(null));

  it('stays off without an ID or on a host that is not listed', () => {
    expect(analyticsConfigured({ ...settings, gaMeasurementId: '' })).toBe(false);
    expect(analyticsConfigured(settings, 'reseller.example')).toBe(false);
    expect(analyticsConfigured(settings)).toBe(true);
  });

  it('measures marketing pages only, never a signed-in screen or a customer link', () => {
    for (const path of ['/', '/signup', '/industries/oems', '/privacy']) {
      expect(isMeasuredPage(path)).toBe(true);
    }
    for (const path of ['/home', '/contacts/12', '/pay/abc', '/sign/token', '/login']) {
      expect(isMeasuredPage(path)).toBe(false);
    }
  });

  it('reports campaign tags and nothing else from the query', () => {
    expect(
      measuredAddress('/signup?utm_source=x&email=a%40b.com&gclid=1#top', 'https://m.in'),
    ).toBe('https://m.in/signup?utm_source=x&gclid=1');
  });

  it('loads the tag only after consent, and switches it off away from marketing pages', () => {
    const flags = window as unknown as Record<string, unknown>;
    measurePage('/', settings);
    expect(tag()).toBeNull();

    setConsent('granted');
    measurePage('/', settings);
    expect(tag()).not.toBeNull();
    expect(flags['ga-disable-G-TEST123']).toBe(false);

    measurePage('/contacts/12', settings);
    expect(flags['ga-disable-G-TEST123']).toBe(true);
    tag()!.remove();
  });
});
