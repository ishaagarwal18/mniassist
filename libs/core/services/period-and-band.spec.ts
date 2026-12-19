import { describe, expect, it } from 'vitest';

import { SalesPeriodKind } from '@autoreach/api/pipeline/sales-period-kind.enum';
import { shiftPeriod } from './forecast.store';
import { bandOf } from './pipeline.service';

describe('shiftPeriod', () => {
  const anchor = new Date(2026, 11, 19); // 19 Dec 2026

  it('moves by whole months and gives the first of the month', () => {
    expect(shiftPeriod(anchor, SalesPeriodKind.Month, 0)).toBe('2026-12-01');
    expect(shiftPeriod(anchor, SalesPeriodKind.Month, 1)).toBe('2027-01-01');
    expect(shiftPeriod(anchor, SalesPeriodKind.Month, -1)).toBe('2026-11-01');
    expect(shiftPeriod(anchor, SalesPeriodKind.Month, -12)).toBe('2025-12-01');
  });

  it('moves by three months for a quarter', () => {
    expect(shiftPeriod(anchor, SalesPeriodKind.Quarter, 1)).toBe('2027-03-01');
    expect(shiftPeriod(anchor, SalesPeriodKind.Quarter, -1)).toBe('2026-09-01');
    expect(shiftPeriod(anchor, SalesPeriodKind.Quarter, -4)).toBe('2025-12-01');
  });

  it('does not skip a short month when the anchor is on the 31st', () => {
    expect(shiftPeriod(new Date(2026, 0, 31), SalesPeriodKind.Month, 1)).toBe('2026-02-01');
    expect(shiftPeriod(new Date(2026, 2, 31), SalesPeriodKind.Month, -1)).toBe('2026-02-01');
  });
});

describe('bandOf', () => {
  it('calls a score of 70 or more hot, 40 to 69 warm, and under 40 cold', () => {
    expect(bandOf(100)).toBe('hot');
    expect(bandOf(70)).toBe('hot');
    expect(bandOf(69)).toBe('warm');
    expect(bandOf(40)).toBe('warm');
    expect(bandOf(39)).toBe('cold');
    expect(bandOf(0)).toBe('cold');
  });
});
