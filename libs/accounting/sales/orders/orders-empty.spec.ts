import { describe, expect, it } from 'vitest';
import { salesOrdersEmptyText } from './orders-empty';

describe('sales orders empty state', () => {
  it('says there are none yet when the workspace has no orders', () => {
    expect(salesOrdersEmptyText(0)).toBe(
      'No sales orders yet. Choose “New sales order” when a customer confirms a purchase.',
    );
  });

  it('blames the filters only when orders exist that they hide', () => {
    const text = salesOrdersEmptyText(12);
    expect(text).toContain('match these filters');
    expect(text).not.toContain('criteria');
  });
});
