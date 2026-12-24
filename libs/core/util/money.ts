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

// ---- Amount in words ------------------------------------------------------------------
// The same wording the API prints under the total of a quotation or an invoice (AmountInWords.cs): keep the two in step.

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** The major and minor unit of each currency, as written in words. */
const UNIT_NAMES: Record<string, [string, string]> = {
  INR: ['Rupees', 'Paise'],
  USD: ['US Dollars', 'Cents'],
  EUR: ['Euro', 'Cents'],
  GBP: ['Pounds Sterling', 'Pence'],
  AED: ['UAE Dirhams', 'Fils'],
  SAR: ['Saudi Riyals', 'Halalas'],
  QAR: ['Qatari Riyals', 'Dirhams'],
  OMR: ['Omani Rials', 'Baisa'],
  KWD: ['Kuwaiti Dinars', 'Fils'],
  BHD: ['Bahraini Dinars', 'Fils'],
  SGD: ['Singapore Dollars', 'Cents'],
  MYR: ['Malaysian Ringgit', 'Sen'],
  AUD: ['Australian Dollars', 'Cents'],
  NZD: ['New Zealand Dollars', 'Cents'],
  CAD: ['Canadian Dollars', 'Cents'],
  CHF: ['Swiss Francs', 'Rappen'],
  JPY: ['Japanese Yen', ''],
  CNY: ['Chinese Yuan', 'Fen'],
  HKD: ['Hong Kong Dollars', 'Cents'],
  THB: ['Thai Baht', 'Satang'],
  IDR: ['Indonesian Rupiah', 'Sen'],
  LKR: ['Sri Lankan Rupees', 'Cents'],
  NPR: ['Nepalese Rupees', 'Paisa'],
  BDT: ['Bangladeshi Taka', 'Poisha'],
  ZAR: ['South African Rand', 'Cents'],
  KES: ['Kenyan Shillings', 'Cents'],
};

function below1000(n: number): string {
  const words: string[] = [];
  if (n >= 100) {
    words.push(ONES[Math.floor(n / 100)] + ' Hundred');
    n %= 100;
    if (n > 0) words.push('and');
  }
  if (n >= 20) words.push(TENS[Math.floor(n / 10)] + (n % 10 > 0 ? '-' + ONES[n % 10] : ''));
  else if (n > 0) words.push(ONES[n]);
  return words.join(' ');
}

/** A whole number in words: Indian grouping (lakh, crore) when asked, else thousand, million, billion. */
function numberInWords(n: number, indian: boolean): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const add = (group: number, unit: string) => {
    if (group === 0) return;
    const spoken = group >= 1000 ? numberInWords(group, indian) : below1000(group);
    parts.push(unit ? spoken + ' ' + unit : spoken);
  };
  if (indian) {
    add(Math.floor(n / 10_000_000), 'Crore');
    add(Math.floor(n / 100_000) % 100, 'Lakh');
    add(Math.floor(n / 1000) % 100, 'Thousand');
    add(n % 1000, '');
  } else {
    add(Math.floor(n / 1e12) % 1000, 'Trillion');
    add(Math.floor(n / 1e9) % 1000, 'Billion');
    add(Math.floor(n / 1e6) % 1000, 'Million');
    add(Math.floor(n / 1000) % 1000, 'Thousand');
    add(n % 1000, '');
  }
  return parts.join(' ');
}

/** "Rupees One Lakh Twenty-Five Thousand and Fifty Paise Only": an amount in minor units written out. */
export function amountInWords(minor: number, currency = 'INR'): string {
  if (!Number.isFinite(minor)) return '';
  const code = currency.trim().toUpperCase();
  const digits = minorUnits(code);
  const [major, minorName] = UNIT_NAMES[code] ?? [code, ''];
  const abs = Math.abs(Math.round(minor));
  const scale = 10 ** digits;
  const whole = Math.floor(abs / scale);
  const fraction = abs - whole * scale;
  const indian = code === 'INR';
  let text =
    (minor < 0 ? 'Minus ' : '') +
    major +
    ' ' +
    (whole === 0 ? 'Zero' : numberInWords(whole, indian));
  if (fraction > 0 && minorName)
    text += ' and ' + numberInWords(fraction, indian) + ' ' + minorName;
  return text + ' Only';
}
