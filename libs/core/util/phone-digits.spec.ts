import { describe, expect, it } from 'vitest';
import { toE164Digits, toInternationalDigits } from './phone-digits';

describe('phone digits', () => {
  it('gives a bare 10-digit number the Indian code, and leaves the rest as typed', () => {
    expect(toE164Digits('98123 45678')).toBe('919812345678');
    expect(toE164Digits('+971 50 123 4567')).toBe('971501234567');
  });

  it('takes a number written with a plus or 00 as already international', () => {
    // 1 + 9 digits is a US number a digit short: it must not be mistaken for a bare Indian number.
    expect(toInternationalDigits('+1 415 555 012')).toBe('1415555012');
    expect(toInternationalDigits('001415555012')).toBe('1415555012');
    expect(toInternationalDigits('+91 98123 45678')).toBe('919812345678');
  });

  it('gives an older bare 10-digit number the Indian code', () => {
    expect(toInternationalDigits('98123 45678')).toBe('919812345678');
    expect(toInternationalDigits('')).toBe('');
  });
});
