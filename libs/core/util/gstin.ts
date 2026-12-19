/**
 * The one GSTIN and PAN check in the web app, the same rule as the API's `GstinRules`: trimmed and upper-cased, fifteen characters in
 * the GSTIN shape, and a state code GST has issued (01 to 38, 97 other territory, 99 centre jurisdiction). Every form that takes a
 * GSTIN calls this, so one screen cannot accept what the server will refuse.
 */
const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

const clean = (value: string | null | undefined): string => (value ?? '').trim().toUpperCase();

/** A state code GST has issued: 01 to 38, 97 or 99. */
export function isKnownStateCode(code: string): boolean {
  if (!/^[0-9]{2}$/.test(code)) return false;
  const n = Number(code);
  return (n >= 1 && n <= 38) || n === 97 || n === 99;
}

export function isValidGstin(value: string | null | undefined): boolean {
  const g = clean(value);
  return GSTIN.test(g) && isKnownStateCode(g.slice(0, 2));
}

export function isValidPan(value: string | null | undefined): boolean {
  return PAN.test(clean(value));
}

/** The two digits a GSTIN starts with, or null while it is too short or does not start with digits. */
export function gstinStateCode(value: string | null | undefined): string | null {
  const code = clean(value).slice(0, 2);
  return /^[0-9]{2}$/.test(code) ? code : null;
}
