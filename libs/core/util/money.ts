/**
 * Money in any currency. Amounts are whole minor units (paise, cents), as the API keeps them. Rupees keep Indian digit grouping
 * (8,40,000); every other currency uses international grouping with its own sign and decimals (yen has none, dinars have three).
 */
import { NO_VALUE } from './format';

/** Digits after the decimal point, from Intl itself: 2 for rupees and dollars, 0 for yen, 3 for dinars. */
export function minorUnits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

/** The sign used in front of an amount ("₹", "$", "€"); the code itself when the locale has none. */
export function currencySymbol(currency: string): string {
  try {
    const part = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((p) => p.type === 'currency');
    return part?.value ?? currency;
  } catch {
    return currency;
  }
}

/**
 * ₹1,85,000 · $1,850.50 · ¥185,000. A whole amount drops the decimals; a missing or broken number reads as a dash, never "NaN".
 * The sign goes before the symbol ("-$42.50").
 */
export function formatMoney(minor: number, currency = 'INR'): string {
  if (!Number.isFinite(minor)) return NO_VALUE;
  const digits = minorUnits(currency);
  const major = minor / 10 ** digits;
  const whole = Number.isInteger(major);
  const fraction = whole ? 0 : digits;
  const nf = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: fraction,
    maximumFractionDigits: fraction,
  });
  const text = nf.format(Math.abs(major));
  const negative = major < 0 && Number(text.replace(/[^\d.]/g, '')) !== 0;
  return (negative ? '-' : '') + text;
}

/**
 * The amount typed by staff ("1,850.50", "$ 1850") as minor units, null when blank, undefined when unreadable. Mirrors
 * parseRupees for any currency.
 */
export function parseMoney(text: string, currency = 'INR'): number | null | undefined {
  if (text.trim() === '') return null;
  const t = text.replace(/[^\d.]/g, '');
  if (t === '') return undefined;
  const digits = minorUnits(currency);
  const pattern = digits === 0 ? /^\d{1,12}$/ : new RegExp(`^\\d{1,12}(\\.\\d{1,${digits}})?$`);
  if (!pattern.test(t)) return undefined;
  return Math.round(Number(t) * 10 ** digits);
}

/**
 * An amount from one currency into another. `rates` holds, per foreign currency, how many units of `base` one unit of it is worth.
 * Null when either side has no rate: a total is never built from a guessed figure. Same arithmetic as the API's CurrencyCatalog.
 */
export function convertMinor(
  minor: number,
  from: string,
  to: string,
  base: string,
  rates: Record<string, number>,
): number | null {
  if (!Number.isFinite(minor)) return null;
  if (from === to) return minor;
  const rate = (code: string) => (code === base ? 1 : (rates[code] ?? 0));
  const fromRate = rate(from);
  const toRate = rate(to);
  if (!(fromRate > 0) || !(toRate > 0)) return null;
  const major = (minor / 10 ** minorUnits(from)) * fromRate;
  const converted = major / toRate;
  const scaled = converted * 10 ** minorUnits(to);
  return Math.sign(scaled) * Math.round(Math.abs(scaled));
}

/**
 * An amount on a document in the workspace's base currency, using the rate fixed on the document when it was made (so a later change to the
 * saved rates does not move old totals). Same currency: unchanged.
 */
export function toBaseMinor(minor: number, currency: string, rate: number, base: string): number {
  if (!Number.isFinite(minor)) return 0;
  if (currency === base || !(rate > 0)) return minor;
  const major = (minor / 10 ** minorUnits(currency)) * rate;
  const scaled = major * 10 ** minorUnits(base);
  return Math.sign(scaled) * Math.round(Math.abs(scaled));
}
