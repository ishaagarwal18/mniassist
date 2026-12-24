import { describe, expect, it } from 'vitest';
import {
  convertMinor,
  currencySymbol,
  formatMoney,
  minorUnits,
  parseMoney,
  toBaseMinor,
} from './money';

describe('money', () => {
  it('knows the minor units of a currency', () => {
    expect(minorUnits('INR')).toBe(2);
    expect(minorUnits('USD')).toBe(2);
    expect(minorUnits('JPY')).toBe(0);
    expect(minorUnits('KWD')).toBe(3);
  });

  it('formats rupees with Indian grouping and other currencies with their own sign', () => {
    expect(formatMoney(84_000_000, 'INR')).toBe('₹8,40,000');
    expect(formatMoney(185_050, 'USD')).toBe('$1,850.50');
    expect(formatMoney(185_000, 'USD')).toBe('$1,850');
    expect(formatMoney(185_000, 'JPY')).toBe('¥185,000');
    expect(formatMoney(1_500, 'KWD')).toContain('1.5');
  });

  it('puts the minus before the sign and never shows NaN', () => {
    expect(formatMoney(-4_250, 'USD')).toBe('-$42.50');
    expect(formatMoney(Number.NaN, 'USD')).toBe('–');
  });

  it('defaults to rupees', () => {
    expect(formatMoney(150_000)).toBe('₹1,500');
    expect(currencySymbol('INR')).toBe('₹');
    expect(currencySymbol('EUR')).toBe('€');
  });

  it('reads typed amounts as minor units for the currency', () => {
    expect(parseMoney('1,850.50', 'USD')).toBe(185_050);
    expect(parseMoney('$ 1850', 'USD')).toBe(185_000);
    expect(parseMoney('185000', 'JPY')).toBe(185_000);
    expect(parseMoney('185000.5', 'JPY')).toBeUndefined();
    expect(parseMoney('', 'USD')).toBeNull();
    expect(parseMoney('abc', 'USD')).toBeUndefined();
  });

  describe('convertMinor', () => {
    const rates = { USD: 83.25, EUR: 90, JPY: 0.55, KWD: 270 };
    it('returns the amount for the same currency', () => {
      expect(convertMinor(12345, 'INR', 'INR', 'INR', rates)).toBe(12345);
    });
    it('goes from a foreign currency into the base and back', () => {
      expect(convertMinor(1000, 'USD', 'INR', 'INR', rates)).toBe(83_250);
      expect(convertMinor(832_500, 'INR', 'USD', 'INR', rates)).toBe(10_000);
    });
    it('goes between two foreign currencies through the base', () => {
      expect(convertMinor(10_000, 'EUR', 'USD', 'INR', rates)).toBe(10_811);
    });
    it('respects currencies with no or three decimals', () => {
      expect(convertMinor(1000, 'JPY', 'INR', 'INR', rates)).toBe(55_000);
      expect(convertMinor(27_000, 'INR', 'KWD', 'INR', rates)).toBe(1000);
    });
    it('is null when a rate is missing, never a guess', () => {
      expect(convertMinor(1000, 'GBP', 'INR', 'INR', rates)).toBeNull();
      expect(convertMinor(1000, 'INR', 'GBP', 'INR', rates)).toBeNull();
    });
    it('rounds negatives away from zero like the API', () => {
      expect(convertMinor(-1000, 'USD', 'INR', 'INR', rates)).toBe(-83_250);
    });
  });

  describe('toBaseMinor', () => {
    it('uses the rate fixed on the document', () => {
      expect(toBaseMinor(10_000, 'USD', 83.25, 'INR')).toBe(832_500);
      expect(toBaseMinor(10_000, 'EUR', 90, 'INR')).toBe(900_000);
    });
    it('leaves the base currency alone, and a document with no usable rate', () => {
      expect(toBaseMinor(12_345, 'INR', 1, 'INR')).toBe(12_345);
      expect(toBaseMinor(12_345, 'USD', 0, 'INR')).toBe(12_345);
    });
    it('goes into a base with other decimals', () => {
      expect(toBaseMinor(832_500, 'INR', 0.012, 'USD')).toBe(9_990);
    });
  });
});
