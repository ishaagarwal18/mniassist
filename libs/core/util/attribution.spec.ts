import { beforeEach, describe, expect, it } from 'vitest';

import { captureAttribution, clearAttribution, readAttribution } from './attribution';

describe('signup attribution', () => {
  const visit = new Date('2026-12-30T10:00:00Z');
  const later = (days: number) => new Date(visit.getTime() + days * 86_400_000);

  beforeEach(() => localStorage.clear());

  it('keeps the tags and the page a campaign link opened', () => {
    captureAttribution(
      'https://mniassist.com/industries/oems?utm_source=google&utm_campaign=amc&gclid=abc&x=1',
      visit,
    );

    expect(readAttribution(visit)).toEqual({
      utmSource: 'google',
      utmCampaign: 'amc',
      gclid: 'abc',
      landingPage: '/industries/oems',
      visitedAt: visit.toISOString(),
    });
  });

  it('keeps the last tagged visit when a later one has no tags', () => {
    captureAttribution('https://mniassist.com/?utm_source=linkedin', visit);
    captureAttribution('https://mniassist.com/signup?plan=pro', later(1));

    expect(readAttribution(later(1))?.utmSource).toBe('linkedin');
  });

  it('lets a newer campaign replace an older one', () => {
    captureAttribution('https://mniassist.com/?utm_source=linkedin&utm_term=amc', visit);
    captureAttribution('https://mniassist.com/roi?gclid=new', later(1));

    expect(readAttribution(later(1))).toMatchObject({ gclid: 'new', landingPage: '/roi' });
    expect(readAttribution(later(1))?.utmSource).toBeUndefined();
  });

  it("ignores a tagged link to a customer's own page", () => {
    captureAttribution('https://mniassist.com/pay/secret-token?utm_source=email', visit);

    expect(readAttribution(visit)).toBeNull();
  });

  it('forgets a visit after 90 days, or once cleared', () => {
    captureAttribution('https://mniassist.com/?utm_source=google', visit);
    expect(readAttribution(later(91))).toBeNull();

    clearAttribution();
    expect(readAttribution(visit)).toBeNull();
  });
});
