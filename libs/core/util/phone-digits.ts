/** What a typed number becomes on the wire: a bare 10-digit Indian number gets the country code added; anything else is kept as
 *  typed, digits only. Mirrors the server's own `PhoneNumberRules.Normalise` for the one case a client can resolve without it. */
export function toE164Digits(typed: string): string {
  const digits = typed.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

/**
 * A number as a form holds it, with its country code, digits only. One written with a plus (or 00) is already international and is
 * taken as it is; a bare 10-digit one (an older saved number) is an Indian one. A number a phone field produced always starts with a
 * plus, so a short UAE or US number is never mistaken for an Indian one.
 */
export function toInternationalDigits(value: string): string {
  const text = (value ?? '').trim();
  const digits = text.replace(/\D/g, '');
  return /^(\+|00)/.test(text) ? digits.replace(/^00/, '') : toE164Digits(digits);
}
