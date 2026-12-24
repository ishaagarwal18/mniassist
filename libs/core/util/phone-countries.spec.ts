import { describe, expect, it } from 'vitest';
import {
  PHONE_COUNTRIES,
  countryByDial,
  countryByIso,
  joinInternational,
  lengthProblem,
  lengthsLabel,
  nationalDigits,
  phoneProblem,
  splitInternational,
} from './phone-countries';

const india = countryByIso('IN')!;
const uae = countryByIso('AE')!;

describe('phone countries', () => {
  it('lists every country with India first and the rest by name', () => {
    expect(PHONE_COUNTRIES.length).toBeGreaterThan(200);
    expect(PHONE_COUNTRIES[0].iso).toBe('IN');
    const rest = PHONE_COUNTRIES.slice(1).map((c) => c.name);
    expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b)));
    expect(india.name).toBe('India');
    expect(india.dial).toBe('91');
  });

  it('knows the exact lengths of the countries we sell to', () => {
    expect(india.lengths).toEqual([10]);
    expect(countryByIso('US')!.lengths).toEqual([10]);
    expect(countryByIso('SA')!.lengths).toEqual([9]);
    expect(countryByIso('SG')!.lengths).toEqual([8]);
    expect(countryByIso('AU')!.lengths).toEqual([9]);
    expect(uae.lengths).toEqual([8, 9]);
    expect(countryByIso('GB')!.lengths).toEqual([9, 10]);
  });

  it('reads a calling code to the main country that uses it', () => {
    expect(countryByDial('1')!.iso).toBe('US');
    expect(countryByDial('44')!.iso).toBe('GB');
    expect(countryByDial('971')!.iso).toBe('AE');
    expect(countryByDial('0')).toBeUndefined();
  });

  it('words the allowed lengths', () => {
    expect(lengthsLabel([10])).toBe('10 digits');
    expect(lengthsLabel([8, 9])).toBe('8 or 9 digits');
    expect(lengthsLabel([8, 9, 10])).toBe('8 to 10 digits');
    expect(lengthsLabel([8, 10])).toBe('8 or 10 digits');
    expect(lengthsLabel([6, 8, 9, 12])).toBe('6, 8, 9 or 12 digits');
  });

  describe('length', () => {
    it('accepts exactly the lengths the country has', () => {
      expect(lengthProblem(india, '9812345678')).toBeNull();
      expect(lengthProblem(uae, '501234567')).toBeNull();
      expect(lengthProblem(uae, '50123456')).toBeNull();
    });
    it('names the country and the length when it is wrong', () => {
      expect(lengthProblem(india, '981234567')).toBe(
        'A number in India has 10 digits. This one has 9.',
      );
      expect(lengthProblem(india, '98123456789')).toBe(
        'A number in India has 10 digits. This one has 11.',
      );
      expect(lengthProblem(uae, '5012345')).toContain('8 or 9 digits');
    });
    it('says nothing about an empty number', () => {
      expect(lengthProblem(india, '')).toBeNull();
    });
  });

  describe('what was typed', () => {
    it('keeps digits only', () => {
      expect(nationalDigits('98123 45678', india)).toBe('9812345678');
      expect(nationalDigits('(981) 234-5678', india)).toBe('9812345678');
    });
    it('drops a pasted country code', () => {
      expect(nationalDigits('+91 98123 45678', india)).toBe('9812345678');
      expect(nationalDigits('0091 98123 45678', india)).toBe('9812345678');
    });
    it('drops the 0 dialled inside the country, only when that makes the length right', () => {
      expect(nationalDigits('098123 45678', india)).toBe('9812345678');
      expect(nationalDigits('09812345', india)).toBe('09812345');
    });
    it('drops a country code pasted without a plus, only when what is left is a length the country has', () => {
      expect(nationalDigits('919812345678', india)).toBe('9812345678');
      expect(nationalDigits('971501234567', uae)).toBe('501234567');
      expect(nationalDigits('9712345', uae)).toBe('9712345');
    });
    it('does not eat digits that merely look like a code', () => {
      // 91 at the start of a 10-digit Indian number is the number, not a country code.
      expect(nationalDigits('9123456789', india)).toBe('9123456789');
    });
  });

  describe('a number with its country code', () => {
    it('splits into country and number, with or without a plus', () => {
      const a = splitInternational('+919812345678')!;
      expect(a.country.iso).toBe('IN');
      expect(a.national).toBe('9812345678');
      expect(splitInternational('971501234567')!.country.iso).toBe('AE');
      expect(splitInternational('14155550123')!.country.iso).toBe('US');
    });
    it('joins back into digits', () => {
      expect(joinInternational(india, '9812345678')).toBe('919812345678');
      expect(joinInternational(india, '')).toBe('');
    });
    it('checks the length for the country its code names', () => {
      expect(phoneProblem('919812345678')).toBeNull();
      expect(phoneProblem('+919812345678')).toBeNull();
      expect(phoneProblem('91981234567')).toBe('A number in India has 10 digits. This one has 9.');
      expect(phoneProblem('97150123456')).toBeNull(); // 8 digits after 971
      expect(phoneProblem('971501234567')).toBeNull(); // 9 digits
      expect(phoneProblem('9715012345')).toContain('8 or 9 digits'); // 7
      expect(phoneProblem('971501')).toContain('United Arab Emirates');
      expect(phoneProblem('')).toBeNull();
      expect(phoneProblem(null)).toBeNull();
      expect(phoneProblem('91')).toBe('Enter the number after the country code.');
      expect(phoneProblem('0')).toBe('Choose the country, then enter the number.');
    });
  });
});
