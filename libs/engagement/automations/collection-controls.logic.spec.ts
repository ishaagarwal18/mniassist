import { describe, expect, it } from 'vitest';
import {
  assignInput,
  calendarForm,
  calendarInput,
  riskTone,
  scheduleLabel,
} from './collection-controls.logic';

const dto = {
  isOwn: true,
  timeZoneId: 'Asia/Kolkata',
  days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, isOpen: day !== 0 })),
  holidays: [{ date: '2026-12-25', name: 'Christmas' }],
};

describe('collection calendar form', () => {
  it('reads the open weekdays and holidays and sends them back with fixed hours', () => {
    const input = calendarInput(calendarForm(dto));
    expect(typeof input).toBe('object');
    if (typeof input === 'string') return;
    expect(input.days.find((d) => d.day === 0)).toEqual({
      day: 0,
      isOpen: false,
      opens: null,
      closes: null,
    });
    expect(input.days.find((d) => d.day === 1)?.opens).toBe('09:30');
    expect(input.holidays).toEqual([{ date: '2026-12-25', name: 'Christmas' }]);
  });

  it('refuses a week with no open day, a holiday without a date, and a repeated date', () => {
    const none = calendarForm(dto);
    for (const d of Object.keys(none.open)) none.open[Number(d)] = false;
    expect(calendarInput(none)).toBe('Leave at least one weekday open.');

    const blank = calendarForm(dto);
    blank.holidays.push({ date: '', name: '' });
    expect(calendarInput(blank)).toBe('Give every holiday a date.');

    const twice = calendarForm(dto);
    twice.holidays.push({ date: '2026-12-25', name: 'again' });
    expect(calendarInput(twice)).toBe('Each holiday date can be listed once.');
  });
});

describe('schedule assignment', () => {
  const o = { kind: 'erp' as const, invoiceId: 'i1', customerId: 'c1' };

  it('addresses a customer or an invoice', () => {
    expect(assignInput(o, 'customer', 'a1')).toEqual({
      scope: 'customer',
      customerId: 'c1',
      automationId: 'a1',
    });
    expect(assignInput(o, 'invoice', 'a1')).toEqual({
      scope: 'invoice',
      invoiceKind: 'erp',
      invoiceId: 'i1',
      automationId: 'a1',
    });
  });

  it('labels the standard schedule and an assigned one', () => {
    expect(scheduleLabel({})).toBe('Standard');
    expect(scheduleLabel({ scheduleName: 'Firm', scheduleScope: 'customer' })).toBe(
      'Firm (this customer)',
    );
    expect(scheduleLabel({ scheduleName: 'Firm', scheduleScope: 'invoice' })).toBe(
      'Firm (this invoice)',
    );
  });

  it('colours the tiers', () => {
    expect([riskTone('low'), riskTone('medium'), riskTone('high')]).toEqual([
      'good',
      'amber',
      'bad',
    ]);
  });
});
