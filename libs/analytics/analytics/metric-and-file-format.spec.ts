import { describe, expect, it } from 'vitest';

import { DashboardMetricUnit } from '@autoreach/api/analytics';
import { formatMetric } from './dashboard-home';
import { fileSize } from '../reports/my-exports';

describe('formatMetric', () => {
  it('shows a rate as a percentage with one decimal', () => {
    expect(formatMetric(0.968, DashboardMetricUnit.Rate)).toBe('96.8%');
    expect(formatMetric(0, DashboardMetricUnit.Rate)).toBe('0.0%');
  });

  it('shows money from paise in whole rupees, and compact from a lakh', () => {
    expect(formatMetric(2_254_100, DashboardMetricUnit.Rupees)).toBe('₹22,541');
    expect(formatMetric(9_999_999, DashboardMetricUnit.Rupees)).toBe(
      '₹1,00,000'.replace('1,00,000', '1,00,000'),
    );
    expect(formatMetric(10_000_000, DashboardMetricUnit.Rupees)).toBe('₹1.0L');
    expect(formatMetric(2_500_000_000, DashboardMetricUnit.Rupees)).toBe('₹2.50 Cr');
  });

  it('shows a count with Indian grouping', () => {
    expect(formatMetric(1_234_567, DashboardMetricUnit.Count)).toBe('12,34,567');
  });
});

describe('fileSize', () => {
  it('uses bytes, then KB, then MB', () => {
    expect(fileSize(0)).toBe('0 B');
    expect(fileSize(1023)).toBe('1023 B');
    expect(fileSize(1024)).toBe('1 KB');
    expect(fileSize(150 * 1024)).toBe('150 KB');
    expect(fileSize(1024 * 1024)).toBe('1.0 MB');
    expect(fileSize(5.25 * 1024 * 1024)).toBe('5.3 MB');
  });
});
