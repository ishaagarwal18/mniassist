import { afterEach, describe, expect, it, vi } from 'vitest';

import { addToDate, localToday } from './amc-dates';

describe('addToDate', () => {
  it('adds days across a month and a year end', () => {
    expect(addToDate('2026-01-30', 3)).toBe('2026-02-02');
    expect(addToDate('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('subtracts days', () => {
    expect(addToDate('2026-03-01', -1)).toBe('2026-02-28');
    expect(addToDate('2024-03-01', -1)).toBe('2024-02-29');
  });

  it('adds years first, so a contract that starts 1 Jan 2026 ends 31 Dec 2026', () => {
    expect(addToDate('2026-01-01', -1, 1)).toBe('2026-12-31');
    expect(addToDate('2026-12-02', -1, 1)).toBe('2027-12-01');
  });

  it('puts a leap day started on 29 Feb into March of a non-leap year, then counts back a day', () => {
    expect(addToDate('2024-02-29', 0, 1)).toBe('2025-03-01');
    expect(addToDate('2024-02-29', -1, 1)).toBe('2025-02-28');
  });

  it('pads single-digit months and days', () => {
    expect(addToDate('2026-02-03', 0)).toBe('2026-02-03');
    expect(addToDate('2026-09-09', 1)).toBe('2026-09-10');
  });
});

describe('localToday', () => {
  afterEach(() => vi.useRealTimers());

  it("is today's date in the same yyyy-mm-dd shape", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 19, 15, 30));
    expect(localToday()).toBe('2026-12-19');
  });
});
