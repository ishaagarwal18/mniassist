import { describe, expect, it } from 'vitest';
import {
  IndiaMartLeadStatus,
  IndiaMartReplyStatus,
} from '@autoreach/api/india-mart/india-mart.service';
import { leadLabel, minuteToTime, replyLabel, replyTone, timeToMinute } from './indiamart.logic';

describe('IndiaMART screen logic', () => {
  it('labels reply states the way a person reads them', () => {
    expect(replyLabel(IndiaMartReplyStatus.None)).toBe('Pending');
    expect(replyLabel(IndiaMartReplyStatus.PendingApproval)).toBe('Needs approval');
    expect(replyTone(IndiaMartReplyStatus.Failed)).toBe('bad');
    expect(replyTone(IndiaMartReplyStatus.Sent)).toBe('good');
  });

  it('shows a converted lead as converted even when imported', () => {
    expect(leadLabel(IndiaMartLeadStatus.Imported, true)).toBe('Converted');
    expect(leadLabel(IndiaMartLeadStatus.Failed, false)).toBe('Import failed');
  });

  it('round-trips working hours between minutes and time inputs', () => {
    expect(minuteToTime(570)).toBe('09:30');
    expect(minuteToTime(null)).toBe('');
    expect(timeToMinute('09:30')).toBe(570);
    expect(timeToMinute('25:00')).toBeNull();
    expect(timeToMinute('')).toBeNull();
  });
});
