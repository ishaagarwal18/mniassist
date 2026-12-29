import { describe, expect, it } from 'vitest';

import {
  avatarInitials,
  count,
  initial,
  initials,
  inr,
  inrCompact,
  pct,
  untilLabel,
  withPlus,
} from './format';

describe('inr', () => {
  it('groups digits the Indian way, from paise', () => {
    expect(inr(84_000_000)).toBe('₹8,40,000');
    expect(inr(1_00_00_000_00)).toBe('₹1,00,00,000');
  });

  it('shows paise only under ₹100, and only when there are any', () => {
    expect(inr(4_250)).toBe('₹42.50');
    expect(inr(4_200)).toBe('₹42');
    expect(inr(0)).toBe('₹0');
    expect(inr(99_99)).toBe('₹99.99');
  });

  it('rounds an amount of ₹100 or more to whole rupees, so it is a display figure and not an exact one', () => {
    expect(inr(12_345_678)).toBe('₹1,23,457'); // ₹1,23,456.78
    expect(inr(1_000_050)).toBe('₹10,001'); // ₹10,000.50
    expect(inr(10_049)).toBe('₹100'); // ₹100.49
  });

  it('can take rupees instead of paise', () => {
    expect(inr(840_000, { paise: false })).toBe('₹8,40,000');
  });

  it('keeps the sign on a credit', () => {
    expect(inr(-4_250)).toBe('-₹42.50');
    expect(inr(-84_000_000)).toBe('-₹8,40,000');
  });

  it('does not show a minus on an amount that rounds to nothing', () => {
    expect(inr(-0)).toBe('₹0');
  });
});

describe('inrCompact', () => {
  it('writes deal values as lakh and crore', () => {
    expect(inrCompact(4_260_000)).toBe('₹42.6L');
    expect(inrCompact(14_200_000)).toBe('₹1.42 Cr');
    expect(inrCompact(100_000)).toBe('₹1.0L');
    expect(inrCompact(10_000_000)).toBe('₹1.00 Cr');
  });

  it('keeps the sign on a negative figure, in the same compact form', () => {
    expect(inrCompact(-4_260_000)).toBe('-₹42.6L');
    expect(inrCompact(-25_000_000)).toBe('-₹2.50 Cr');
  });

  it('writes anything under a lakh in full rupees', () => {
    expect(inrCompact(99_999)).toBe('₹99,999');
    expect(inrCompact(0)).toBe('₹0');
  });
});

describe('count and pct', () => {
  it('groups a count the Indian way', () => {
    expect(count(1_234_567)).toBe('12,34,567');
  });

  it('gives a percentage, and 0% rather than a division by zero', () => {
    expect(pct(1, 4)).toBe('25.0%');
    expect(pct(1, 3, 0)).toBe('33%');
    expect(pct(5, 0)).toBe('0%');
  });
});

describe('untilLabel', () => {
  const now = new Date('2026-12-19T10:00:00Z');

  it('counts down the service window in hours and minutes', () => {
    expect(untilLabel(new Date('2026-12-19T13:48:00Z'), now)).toBe('3h 48m');
    expect(untilLabel(new Date('2026-12-19T10:05:00Z'), now)).toBe('0h 05m');
  });

  it('is empty once the window has closed or when there is none', () => {
    expect(untilLabel(new Date('2026-12-19T10:00:00Z'), now)).toBeNull();
    expect(untilLabel(new Date('2026-12-19T09:00:00Z'), now)).toBeNull();
    expect(untilLabel(null, now)).toBeNull();
  });
});

describe('initials and withPlus', () => {
  it('takes the first letters of the first two words', () => {
    expect(initials('Asha Patel')).toBe('AP');
    expect(initials('asha kumar patel')).toBe('AK');
    expect(initials('Madonna')).toBe('M');
  });

  it('never cuts an emoji in half or uses one as an initial', () => {
    expect(initials('Shyamal 😎')).toBe('S');
    expect(initials('😎 Shyamal Rao')).toBe('SR');
    expect(initials('Isha Agarwal🌼')).toBe('IA');
    expect(initials('🌼')).toBe('');
    expect(initials('आशा राव')).toBe('आर');
    expect(initials(null)).toBe('');
    expect(initial('😎 raj')).toBe('R');
  });

  it('gives avatar letters by character, never half an emoji', () => {
    expect(avatarInitials('Pushpendra')).toBe('PU');
    expect(avatarInitials('Shyamal 😎')).toBe('SH');
    expect(avatarInitials('Asha Kumar Patel')).toBe('AK');
    expect(avatarInitials('Asha Kumar Patel', 'first-last')).toBe('AP');
    expect(avatarInitials('Isha Agarwal🌼', 'first-last')).toBe('IA');
    expect(avatarInitials('😎')).toBe('');
    expect(avatarInitials('Raj 😎 Mehta', 'first-last')).toBe('RM');
  });

  it('shows a phone number with exactly one plus', () => {
    expect(withPlus('+91 98200 00001')).toBe('+91 98200 00001');
    expect(withPlus('919820000001')).toBe('+919820000001');
    expect(withPlus('++919820000001')).toBe('+919820000001');
    expect(withPlus('')).toBe('');
    expect(withPlus(null)).toBe('');
  });
});

describe('a missing or broken number', () => {
  it('reads as a dash, never NaN or undefined', () => {
    expect(inr(Number.NaN)).toBe('–');
    expect(inr(undefined as unknown as number)).toBe('–');
    expect(inrCompact(Number.NaN)).toBe('–');
    expect(count(undefined as unknown as number)).toBe('–');
    expect(pct(Number.NaN, 10)).toBe('–');
  });
});
