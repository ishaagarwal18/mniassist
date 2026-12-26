import { describe, expect, it } from 'vitest';
import {
  IndiaMartLeadStatus,
  IndiaMartReplyStatus,
} from '@autoreach/api/india-mart/india-mart.service';
import {
  csvCell,
  leadLabel,
  leadsToCsv,
  minuteToTime,
  replyLabel,
  replyTone,
  timeToMinute,
} from './indiamart.logic';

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

  it('writes cells that a spreadsheet will not run as formulas', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('+91 98200 11234')).toBe("'+91 98200 11234");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('Rao, Pumps')).toBe('"Rao, Pumps"');
    expect(csvCell(null)).toBe('');
  });

  it('exports each lead as a row under the headers, in the words the screen uses', () => {
    const csv = leadsToCsv([
      {
        externalId: 'IM-1',
        creationTime: '2026-12-01T10:00:00Z',
        enquiredAtUtc: '2026-11-30T09:00:00Z',
        buyerName: 'Asha Rao',
        message: 'Need 5\nunits',
        status: IndiaMartLeadStatus.Imported,
        replyStatus: IndiaMartReplyStatus.Sent,
        converted: false,
      },
    ]).split('\r\n');
    expect(csv[0].startsWith('Lead id,Lead date,Buyer')).toBe(true);
    expect(csv[1]).toContain('IM-1,2026-11-30T09:00:00Z,Asha Rao');
    expect(csv.join('\n')).toContain('Imported,Sent');
  });
});
