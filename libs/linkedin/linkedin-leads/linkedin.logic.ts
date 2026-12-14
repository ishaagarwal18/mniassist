import {
  LinkedInConnectionStatus,
  LinkedInLeadStatus,
  LinkedInReplyOutcome,
  LinkedInResponseStatus,
} from '@autoreach/api/linkedin/linkedin.service';

export type Tone = 'neutral' | 'amber' | 'teal' | 'good' | 'warn' | 'bad';

export function statusLabel(s: LinkedInLeadStatus, isTest: boolean): string {
  if (isTest) return 'Test';
  switch (s) {
    case LinkedInLeadStatus.Imported:
      return 'In the CRM';
    case LinkedInLeadStatus.Duplicate:
      return 'Added to open enquiry';
    case LinkedInLeadStatus.Rejected:
      return 'No way to reach them';
    case LinkedInLeadStatus.Failed:
      return 'Failed';
    default:
      return 'Received';
  }
}

export function statusTone(s: LinkedInLeadStatus, isTest: boolean): Tone {
  if (isTest) return 'neutral';
  if (s === LinkedInLeadStatus.Imported || s === LinkedInLeadStatus.Duplicate) return 'good';
  if (s === LinkedInLeadStatus.Failed) return 'bad';
  if (s === LinkedInLeadStatus.Rejected) return 'warn';
  return 'amber';
}

export function responseLabel(r: LinkedInResponseStatus): string {
  switch (r) {
    case LinkedInResponseStatus.Started:
      return 'Emailed';
    case LinkedInResponseStatus.ManualFollowUp:
      return 'Needs a person';
    default:
      return 'Waiting';
  }
}

export function responseTone(r: LinkedInResponseStatus): Tone {
  return r === LinkedInResponseStatus.Started
    ? 'good'
    : r === LinkedInResponseStatus.ManualFollowUp
      ? 'warn'
      : 'neutral';
}

export function outcomeLabel(o: LinkedInReplyOutcome): string {
  return o === LinkedInReplyOutcome.Sent
    ? 'Started'
    : o === LinkedInReplyOutcome.Blocked
      ? 'Not sent'
      : 'A person must act';
}

export function connectionLabel(s: LinkedInConnectionStatus): string {
  switch (s) {
    case LinkedInConnectionStatus.Connected:
      return 'Connected';
    case LinkedInConnectionStatus.Expired:
      return 'Expired: connect again';
    case LinkedInConnectionStatus.Unauthorized:
      return 'LinkedIn refused the access: connect again';
    default:
      return 'Not connected';
  }
}

export function connectionTone(s: LinkedInConnectionStatus): Tone {
  return s === LinkedInConnectionStatus.Connected
    ? 'good'
    : s === LinkedInConnectionStatus.NotConnected
      ? 'neutral'
      : 'bad';
}

/** Only a lead that failed, or never finished, can be tried again; a test lead never. */
export function canRetry(s: LinkedInLeadStatus, isTest: boolean): boolean {
  return !isTest && (s === LinkedInLeadStatus.Failed || s === LinkedInLeadStatus.Received);
}

/** The address LinkedIn is asked to send notifications to. */
export function webhookUrl(apiBase: string, origin: string): string {
  return `${(apiBase || origin).replace(/\/+$/, '')}/api/linkedin/webhook`;
}

/** Where LinkedIn sends the browser back after the administrator agrees: this screen. Must match the redirect address registered with the LinkedIn application. */
export function redirectUri(origin: string): string {
  return `${origin.replace(/\/+$/, '')}/linkedin`;
}

/** The share of the largest count, for drawing a bar. Never above 100, never below 0. */
export function barPercent(count: number, max: number): number {
  if (max <= 0 || count <= 0) return 0;
  return Math.min(100, Math.round((count / max) * 100));
}

export function expiresIn(utc: string | null | undefined, nowMs: number): string {
  if (!utc) return '—';
  const days = Math.floor((new Date(utc).getTime() - nowMs) / 86_400_000);
  if (days < 0) return 'Expired';
  return days === 0 ? 'Expires today' : days === 1 ? 'Expires tomorrow' : `Expires in ${days} days`;
}
