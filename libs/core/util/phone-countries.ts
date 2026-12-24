import { PHONE_COUNTRY_DATA } from './phone-countries.data';

/** A country a phone number can be in: its calling code and the lengths its numbers have after it. */
export interface PhoneCountry {
  /** ISO 3166-1 alpha-2, "IN". */
  iso: string;
  /** "India". */
  name: string;
  /** The calling code without the plus, "91". */
  dial: string;
  /** The lengths of the number after the calling code (mobile and landline), ascending. */
  lengths: readonly number[];
}

/** The country a calling code means when several share it (1 is the US, Canada and the Caribbean). */
const MAIN_COUNTRY: Record<string, string> = {
  '1': 'US',
  '7': 'RU',
  '44': 'GB',
  '61': 'AU',
  '47': 'NO',
  '212': 'MA',
  '358': 'FI',
  '590': 'GP',
  '599': 'CW',
};

export const DEFAULT_PHONE_COUNTRY = 'IN';

function regionNames(): Intl.DisplayNames | null {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
}

/** Every country, India first (this platform's customers are there) and the rest by name. */
export const PHONE_COUNTRIES: readonly PhoneCountry[] = (() => {
  const names = regionNames();
  const all = PHONE_COUNTRY_DATA.map(([iso, dial, lengths]) => ({
    iso,
    dial,
    lengths,
    name: names?.of(iso) ?? iso,
  }));
  return all.sort((a, b) =>
    a.iso === DEFAULT_PHONE_COUNTRY
      ? -1
      : b.iso === DEFAULT_PHONE_COUNTRY
        ? 1
        : a.name.localeCompare(b.name),
  );
})();

const BY_ISO = new Map(PHONE_COUNTRIES.map((c) => [c.iso, c]));
const BY_DIAL = (() => {
  const map = new Map<string, PhoneCountry[]>();
  for (const c of PHONE_COUNTRIES) map.set(c.dial, [...(map.get(c.dial) ?? []), c]);
  return map;
})();
const LONGEST_DIAL = Math.max(...PHONE_COUNTRIES.map((c) => c.dial.length));

export function countryByIso(iso: string | null | undefined): PhoneCountry | undefined {
  return iso ? BY_ISO.get(iso.toUpperCase()) : undefined;
}

/** The country for a calling code: the main one when several share it. */
export function countryByDial(dial: string): PhoneCountry | undefined {
  const sharing = BY_DIAL.get(dial);
  return sharing?.find((c) => c.iso === MAIN_COUNTRY[dial]) ?? sharing?.[0];
}

/** "10 digits", "8 or 9 digits", "8 to 10 digits", "6, 8 or 10 digits". */
export function lengthsLabel(lengths: readonly number[]): string {
  if (lengths.length === 1) return `${lengths[0]} digits`;
  const consecutive = lengths.every((n, i) => i === 0 || n === lengths[i - 1] + 1);
  if (consecutive && lengths.length > 2)
    return `${lengths[0]} to ${lengths[lengths.length - 1]} digits`;
  return `${lengths.slice(0, -1).join(', ')} or ${lengths[lengths.length - 1]} digits`;
}

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/**
 * What a person typed or pasted as the number, as national digits: a pasted +91 or 0091 is dropped, and so is the 0 many countries
 * put in front of a number dialled inside the country (098123 45678), when the number is only the right length without it.
 */
export function nationalDigits(typed: string, country: PhoneCountry): string {
  let digits = onlyDigits(typed);
  const fits = (d: string) => country.lengths.includes(d.length);
  if (/^\s*(\+|00)/.test(typed) && digits.replace(/^00/, '').startsWith(country.dial)) {
    digits = digits.replace(/^00/, '').slice(country.dial.length);
  }
  // Pasted without a plus: 919812345678 into India is the code and then the number, when only the number is a length India has.
  if (!fits(digits) && digits.startsWith(country.dial) && fits(digits.slice(country.dial.length))) {
    digits = digits.slice(country.dial.length);
  }
  if (digits.startsWith('0') && !fits(digits) && fits(digits.slice(1))) digits = digits.slice(1);
  return digits;
}

/** What is wrong with a national number for this country, in words, or null when its length is one the country allows. */
export function lengthProblem(country: PhoneCountry, national: string): string | null {
  if (!national) return null;
  if (country.lengths.includes(national.length)) return null;
  return `A number in ${country.name} has ${lengthsLabel(country.lengths)}. This one has ${national.length}.`;
}

/** A number written with its country code, "919812345678" or "+919812345678", as the country and the digits after the code. */
export function splitInternational(
  value: string | null | undefined,
): { country: PhoneCountry; national: string } | null {
  const digits = onlyDigits(value ?? '');
  for (let size = Math.min(LONGEST_DIAL, digits.length); size >= 1; size--) {
    const country = countryByDial(digits.slice(0, size));
    if (country) return { country, national: digits.slice(size) };
  }
  return null;
}

/** The number with its country code, digits only, "919812345678". Empty when no number has been typed. */
export function joinInternational(country: PhoneCountry, national: string): string {
  return national ? country.dial + national : '';
}

/**
 * What is wrong with a number written with its country code, or null. Empty is fine (whether a number is required is the form's
 * business). The country is read from the code, so a number typed without one is refused.
 */
export function phoneProblem(value: string | null | undefined): string | null {
  const digits = onlyDigits(value ?? '');
  if (!digits) return null;
  const parts = splitInternational(digits);
  if (!parts) return 'Choose the country, then enter the number.';
  if (!parts.national) return 'Enter the number after the country code.';
  return lengthProblem(parts.country, parts.national);
}
