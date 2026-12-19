import { describe, expect, it } from 'vitest';

import { KpiDto, KpiUnit } from '@autoreach/api/analytics';
import { formatKpi, kpiNote } from './kpi';

describe('formatKpi', () => {
  it('shows a missing figure as a dash, never as zero', () => {
    expect(formatKpi(KpiUnit.Count, null)).toBe('—');
    expect(formatKpi(KpiUnit.Rupees, undefined)).toBe('—');
  });

  it('writes a count with Indian grouping', () => {
    expect(formatKpi(KpiUnit.Count, 6230)).toBe('6,230');
    expect(formatKpi(KpiUnit.Count, 1_234_567)).toBe('12,34,567');
    expect(formatKpi(KpiUnit.Count, 0)).toBe('0');
  });

  it('writes rupees from paise, and switches to lakh and crore once the figure is large', () => {
    expect(formatKpi(KpiUnit.Rupees, 2_254_100)).toBe('₹22,541');
    expect(formatKpi(KpiUnit.Rupees, 9_999_999)).toBe('₹1,00,000'); // just under ₹1 lakh: still in full
    expect(formatKpi(KpiUnit.Rupees, 10_000_000)).toBe('₹1.0L'); // ₹1 lakh
    expect(formatKpi(KpiUnit.Rupees, 100_000_000)).toBe('₹10.0L');
    expect(formatKpi(KpiUnit.Rupees, 2_500_000_000)).toBe('₹2.50 Cr');
    expect(formatKpi(KpiUnit.Rupees, -2_500_000_000)).toBe('-₹2.50 Cr');
  });

  it('writes a rate as a percentage with one decimal', () => {
    expect(formatKpi(KpiUnit.Rate, 0.968)).toBe('96.8%');
    expect(formatKpi(KpiUnit.Rate, 0)).toBe('0.0%');
    expect(formatKpi(KpiUnit.Rate, 1)).toBe('100.0%');
  });

  it('writes minutes, then hours and minutes from an hour up', () => {
    expect(formatKpi(KpiUnit.Minutes, 11)).toBe('11 min');
    expect(formatKpi(KpiUnit.Minutes, 59.6)).toBe('60 min');
    expect(formatKpi(KpiUnit.Minutes, 60)).toBe('1h 0m');
    expect(formatKpi(KpiUnit.Minutes, 135)).toBe('2h 15m');
  });
});

describe('kpiNote', () => {
  const kpi = (over: Partial<KpiDto>): KpiDto => ({
    key: 'k',
    label: 'Replies',
    unit: KpiUnit.Count,
    current: 120,
    previous: 100,
    higherIsBetter: true,
    scope: 'channel',
    ...over,
  });

  it('says nothing but the scope when not comparing', () => {
    expect(kpiNote(kpi({}), false, 'last month')).toEqual({ note: null, tone: 'neutral' });
    expect(kpiNote(kpi({ scope: 'workspace' }), false, 'last month')).toEqual({
      note: 'All channels',
      tone: 'neutral',
    });
  });

  it('shows the change on the period before, coloured by whether higher is better', () => {
    expect(kpiNote(kpi({}), true, 'last month')).toEqual({ note: '+20% last month', tone: 'good' });
    expect(kpiNote(kpi({ current: 80 }), true, 'last month')).toEqual({
      note: '−20% last month',
      tone: 'bad',
    });
    expect(kpiNote(kpi({ current: 80, higherIsBetter: false }), true, 'last month')).toEqual({
      note: '−20% last month',
      tone: 'good',
    });
  });

  it('stays neutral where better or worse is not meaningful', () => {
    expect(kpiNote(kpi({ higherIsBetter: null }), true, 'last month').tone).toBe('neutral');
  });

  it('compares a rate in points, not percent', () => {
    const r = kpiNote(kpi({ unit: KpiUnit.Rate, current: 0.9, previous: 0.8 }), true, 'last week');
    expect(r).toEqual({ note: '+10 pts last week', tone: 'good' });
  });

  it('says there was nothing before when there is nothing to compare with', () => {
    expect(kpiNote(kpi({ previous: null }), true, 'last month')).toEqual({
      note: 'nothing last month',
      tone: 'neutral',
    });
    expect(kpiNote(kpi({ previous: null, scope: 'workspace' }), true, 'last month').note).toBe(
      'All channels',
    );
  });
});
