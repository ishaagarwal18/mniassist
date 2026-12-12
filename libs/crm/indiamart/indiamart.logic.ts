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
