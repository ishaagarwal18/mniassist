import { describe, expect, it } from 'vitest';
import { dailyBars, runwayNote, runwayTone, shareOf } from './costs.logic';

describe('cost screen logic', () => {
  it('worries as the wallet runs low', () => {
    expect(runwayTone(null)).toBe('neutral');
    expect(runwayTone(30)).toBe('good');
    expect(runwayTone(7)).toBe('amber');
    expect(runwayTone(2)).toBe('bad');
  });

  it('says how long the wallet lasts, or why it cannot', () => {
    expect(runwayNote(12, 500)).toBe('About 12 days at this pace');
    expect(runwayNote(1, 500)).toBe('About 1 day at this pace');
    expect(runwayNote(0, 500)).toBe('Less than a day at this pace');
    expect(runwayNote(null, 0)).toBe('Nothing spent in the last 14 days');
  });

  it('draws a bar for every day, empty ones too, against the busiest day', () => {
    // 1 to 4 Oct in India: from 30 Sep 18:30 UTC.
    const bars = dailyBars(
      [
        { day: '2026-10-02T00:00:00', billedInPaise: 200, messageCount: 4 },
        { day: '2026-10-04T00:00:00', billedInPaise: 100, messageCount: 2 },
      ],
      '2026-09-30T18:30:00Z',
      '2026-10-04T10:00:00Z',
    );
    expect(bars.map((b) => b.day)).toEqual([
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
    ]);
    expect(bars.map((b) => b.height)).toEqual([0, 100, 0, 50]);
  });

  it('keeps a tiny spend visible', () => {
    const bars = dailyBars(
      [
        { day: '2026-10-01T00:00:00', billedInPaise: 10000, messageCount: 1 },
        { day: '2026-10-02T00:00:00', billedInPaise: 1, messageCount: 1 },
      ],
      '2026-09-30T18:30:00Z',
      '2026-10-02T10:00:00Z',
    );
    expect(bars[1].height).toBe(3);
  });

  it('works out a share, and none of nothing', () => {
    expect(shareOf(25, 200)).toBe(13);
    expect(shareOf(5, 0)).toBe(0);
  });
});
