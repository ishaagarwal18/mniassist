import { describe, expect, it } from 'vitest';
import {
  GoogleAdsLeadSource,
  GoogleAdsLeadStatus,
  GoogleAdsQualification,
  GoogleAdsResponseStatus,
} from '@autoreach/api/google-ads/google-ads.service';
import {
  canRetry,
  minuteToTime,
  qualificationLabel,
  responseLabel,
  siteSnippet,
  sourceLabel,
  statusLabel,
  statusTone,
  SUGGESTED_CALL_PURPOSE,
  SUGGESTED_CONSENT_WORDING,
  SUGGESTED_TEXTS,
  tidyList,
  timeToMinute,
  webhookUrl,
} from './google-ads.logic';

describe('Google Ads suggested wording', () => {
  it('never lets the suggested call script quote a price or promise stock or delivery', () => {
    expect(SUGGESTED_CALL_PURPOSE).toContain('Never state or hint at a price');
    expect(SUGGESTED_CALL_PURPOSE).toContain('ask not to be called');
  });

  it('keeps a variable in each place the templates need one', () => {
    const [en, hi, sms] = SUGGESTED_TEXTS;
    expect(en.text).toContain('{{1}}');
    expect(en.text).toContain('{{2}}');
    expect(hi.text).toContain('{{1}}');
    expect(hi.text).toContain('{{2}}');
    expect((sms.text.match(/\{#var#\}/g) ?? []).length).toBe(2);
    expect(SUGGESTED_CONSENT_WORDING).toContain('[Company name]');
  });
});

describe('Google Ads screen logic', () => {
  it('names where a lead came from and what became of it', () => {
    expect(sourceLabel(GoogleAdsLeadSource.LeadForm)).toBe('Google lead form');
    expect(sourceLabel(GoogleAdsLeadSource.WebsiteForm)).toBe('Website form');
    expect(statusLabel(GoogleAdsLeadStatus.Imported, false)).toBe('In the CRM');
    expect(statusLabel(GoogleAdsLeadStatus.Imported, true)).toBe('Test');
    expect(statusLabel(GoogleAdsLeadStatus.Duplicate, false)).toBe('Added to open enquiry');
    expect(statusTone(GoogleAdsLeadStatus.Failed, false)).toBe('bad');
    expect(statusTone(GoogleAdsLeadStatus.Failed, true)).toBe('neutral');
  });

  it('labels qualification and the response the way a person reads them', () => {
    expect(qualificationLabel(GoogleAdsQualification.NotQualified)).toBe('Not qualified');
    expect(responseLabel(GoogleAdsResponseStatus.None)).toBe('Waiting');
    expect(responseLabel(GoogleAdsResponseStatus.Skipped)).toBe('Not sent');
    expect(responseLabel(GoogleAdsResponseStatus.Started)).toBe('Answered');
  });

  it('offers a retry for failed or unprocessed leads, never for a test lead', () => {
    expect(canRetry(GoogleAdsLeadStatus.Failed, false)).toBe(true);
    expect(canRetry(GoogleAdsLeadStatus.Received, false)).toBe(true);
    expect(canRetry(GoogleAdsLeadStatus.Received, true)).toBe(false);
    expect(canRetry(GoogleAdsLeadStatus.Imported, false)).toBe(false);
    expect(canRetry(GoogleAdsLeadStatus.Rejected, false)).toBe(false);
  });

  it('converts quiet hours between minutes and a time box', () => {
    expect(minuteToTime(22 * 60 + 5)).toBe('22:05');
    expect(minuteToTime(null)).toBe('');
    expect(timeToMinute('06:30')).toBe(390);
    expect(timeToMinute('24:00')).toBeNull();
    expect(timeToMinute('')).toBeNull();
  });

  it('builds the address to paste, with one slash between the parts', () => {
    expect(webhookUrl('https://api.example.com/', '/api/google-ads/leads/abc')).toBe(
      'https://api.example.com/api/google-ads/leads/abc',
    );
    expect(webhookUrl('https://api.example.com', 'api/google-ads/site/k')).toBe(
      'https://api.example.com/api/google-ads/site/k',
    );
  });

  it('writes a website snippet that posts to the connection address and carries the click ids', () => {
    const s = siteSnippet('https://api.example.com/api/google-ads/site/k');
    expect(s).toContain('https://api.example.com/api/google-ads/site/k');
    expect(s).toContain('gclid');
    expect(s).toContain('website');
    expect(s).toContain('captcha_token');
  });

  it('tidies a typed list', () => {
    expect(tidyList(' Pune ,, Mumbai;Nashik\n')).toBe('Pune, Mumbai, Nashik');
    expect(tidyList(null)).toBe('');
  });
});
