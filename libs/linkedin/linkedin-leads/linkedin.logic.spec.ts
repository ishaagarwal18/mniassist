import { describe, expect, it } from 'vitest';
import {
  LinkedInConnectionStatus,
  LinkedInLeadStatus,
  LinkedInResponseStatus,
} from '@autoreach/api/linkedin/linkedin.service';
import {
  barPercent,
  canRetry,
  connectionLabel,
  connectionTone,
  expiresIn,
  redirectUri,
  responseLabel,
  statusLabel,
  statusTone,
  webhookUrl,
} from './linkedin.logic';

describe('LinkedIn lead labels', () => {
  it('names each state in plain words and marks a test lead', () => {
    expect(statusLabel(LinkedInLeadStatus.Imported, false)).toBe('In the CRM');
    expect(statusLabel(LinkedInLeadStatus.Rejected, false)).toBe('No way to reach them');
    expect(statusLabel(LinkedInLeadStatus.Failed, true)).toBe('Test');
    expect(statusTone(LinkedInLeadStatus.Failed, false)).toBe('bad');
    expect(statusTone(LinkedInLeadStatus.Failed, true)).toBe('neutral');
  });

  it('says a lead with no email needs a person, never that LinkedIn was messaged', () => {
    expect(responseLabel(LinkedInResponseStatus.ManualFollowUp)).toBe('Needs a person');
    expect(responseLabel(LinkedInResponseStatus.Started)).toBe('Emailed');
    expect(responseLabel(LinkedInResponseStatus.None)).toBe('Waiting');
  });

  it('lets only a failed or unprocessed real lead be tried again', () => {
    expect(canRetry(LinkedInLeadStatus.Failed, false)).toBe(true);
    expect(canRetry(LinkedInLeadStatus.Received, false)).toBe(true);
    expect(canRetry(LinkedInLeadStatus.Imported, false)).toBe(false);
    expect(canRetry(LinkedInLeadStatus.Failed, true)).toBe(false);
  });
});

describe('LinkedIn connection', () => {
  it('tells the administrator to connect again when access is lost', () => {
    expect(connectionLabel(LinkedInConnectionStatus.Expired)).toContain('connect again');
    expect(connectionLabel(LinkedInConnectionStatus.Unauthorized)).toContain('connect again');
    expect(connectionTone(LinkedInConnectionStatus.Connected)).toBe('good');
    expect(connectionTone(LinkedInConnectionStatus.Expired)).toBe('bad');
  });

  it('builds the webhook and redirect addresses without doubled slashes', () => {
    expect(webhookUrl('https://api.example.test/', 'https://app.test')).toBe(
      'https://api.example.test/api/linkedin/webhook',
    );
    expect(webhookUrl('', 'https://app.test/')).toBe('https://app.test/api/linkedin/webhook');
    expect(redirectUri('https://app.test/')).toBe('https://app.test/linkedin');
  });

  it('describes when the access expires', () => {
    const now = Date.UTC(2026, 11, 14);
    expect(expiresIn(null, now)).toBe('—');
    expect(expiresIn('2026-12-10T00:00:00Z', now)).toBe('Expired');
    expect(expiresIn('2026-12-14T10:00:00Z', now)).toBe('Expires today');
    expect(expiresIn('2026-12-15T10:00:00Z', now)).toBe('Expires tomorrow');
    expect(expiresIn('2027-01-14T00:00:00Z', now)).toBe('Expires in 31 days');
  });

  it('keeps a bar between 0 and 100', () => {
    expect(barPercent(5, 10)).toBe(50);
    expect(barPercent(0, 10)).toBe(0);
    expect(barPercent(5, 0)).toBe(0);
    expect(barPercent(20, 10)).toBe(100);
  });
});
