import type { ChipTone } from '@autoreach/ui/chip';
import {
  IndiaMartLeadStatus,
  IndiaMartReplyChannel,
  IndiaMartReplyOutcome,
  IndiaMartReplyStatus,
} from '@autoreach/api/india-mart/india-mart.service';

export function replyLabel(s: IndiaMartReplyStatus): string {
  switch (s) {
    case IndiaMartReplyStatus.PendingApproval:
      return 'Needs approval';
    case IndiaMartReplyStatus.Ready:
      return 'Queued';
    case IndiaMartReplyStatus.Sent:
      return 'Sent';
    case IndiaMartReplyStatus.Failed:
      return 'Failed';
    case IndiaMartReplyStatus.Skipped:
      return 'Skipped';
    default:
      return 'Pending';
  }
}

export function replyTone(s: IndiaMartReplyStatus): ChipTone {
  switch (s) {
    case IndiaMartReplyStatus.Sent:
      return 'good';
    case IndiaMartReplyStatus.Failed:
      return 'bad';
    case IndiaMartReplyStatus.PendingApproval:
      return 'warn';
    case IndiaMartReplyStatus.Ready:
      return 'teal';
    default:
      return 'neutral';
  }
}

export function leadLabel(status: IndiaMartLeadStatus, converted: boolean): string {
  if (converted) return 'Converted';
  if (status === IndiaMartLeadStatus.Failed) return 'Import failed';
  return status === IndiaMartLeadStatus.Imported ? 'Imported' : 'Received';
}

export function leadTone(status: IndiaMartLeadStatus, converted: boolean): ChipTone {
  if (converted) return 'good';
  return status === IndiaMartLeadStatus.Failed ? 'bad' : 'neutral';
}

export function channelLabel(c: IndiaMartReplyChannel): string {
  return c === IndiaMartReplyChannel.Email ? 'Email' : 'WhatsApp';
}

export function outcomeTone(o: IndiaMartReplyOutcome): ChipTone {
  return o === IndiaMartReplyOutcome.Sent
    ? 'good'
    : o === IndiaMartReplyOutcome.Blocked
      ? 'warn'
      : 'bad';
}

/** Minutes after midnight as the time-input value ("09:30"); empty when not set. */
export function minuteToTime(minute: number | null | undefined): string {
  if (minute === null || minute === undefined) return '';
  const m = Math.min(Math.max(minute, 0), 1440);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function timeToMinute(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h > 23 || m > 59 ? null : h * 60 + m;
}

/**
 * A CSV cell. Buyers type these values, so a cell that starts with = + - @ (or a tab or return) would be run as a formula by a
 * spreadsheet: it is prefixed with an apostrophe so it opens as text.
 */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const LEAD_EXPORT_HEADERS = [
  'Lead id',
  'Lead date',
  'Buyer',
  'Company',
  'Mobile',
  'Email',
  'City',
  'Product',
  'Requirement',
  'Status',
  'Reply',
  'Follow-up due',
] as const;

/** The leads as CSV text, one row each, in the same words the screen uses for status and reply. */
export function leadsToCsv(
  leads: readonly {
    externalId: string;
    enquiredAtUtc?: string | null;
    creationTime: string;
    buyerName?: string | null;
    company?: string | null;
    mobile?: string | null;
    email?: string | null;
    city?: string | null;
    product?: string | null;
    message?: string | null;
    status: IndiaMartLeadStatus;
    replyStatus: IndiaMartReplyStatus;
    converted: boolean;
    followUpDueUtc?: string | null;
  }[],
): string {
  const rows = leads.map((l) => [
    l.externalId,
    l.enquiredAtUtc ?? l.creationTime,
    l.buyerName,
    l.company,
    l.mobile,
    l.email,
    l.city,
    l.product,
    l.message,
    leadLabel(l.status, l.converted),
    replyLabel(l.replyStatus),
    l.followUpDueUtc,
  ]);
  return [LEAD_EXPORT_HEADERS as readonly unknown[], ...rows]
    .map((r) => r.map(csvCell).join(','))
    .join('\r\n');
}
