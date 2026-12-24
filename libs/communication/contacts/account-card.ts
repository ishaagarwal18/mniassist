import { isValidGstin } from '@autoreach/core/util/gstin';
import type { CardFields } from './card-text';
import type { CardTargetDef } from './card-review';
import type { AccountDraft } from './account-form.logic';

/**
 * Reading a visiting card into an account. The contact form takes the person on a card; an account is the company: its name, address,
 * PIN code, website and GSTIN. What the card says about the person (name, role, numbers, email) has no field on an account, so it is
 * kept in the account's notes where the team can find it.
 */

/** The fields the review shows when the card is for an account. */
export const ACCOUNT_CARD_TARGETS: readonly CardTargetDef[] = [
  { key: 'name', label: 'Account name' },
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'billingPincode', label: 'PIN code' },
  { key: 'gstin', label: 'GSTIN' },
  { key: 'website', label: 'Website' },
  { key: 'notes', label: 'Contact on the card (kept in notes)' },
];

/** A line that is part of a street address. */
const ADDRESS_WORDS =
  /\b(road|rd|street|st|lane|nagar|plot|gate|industrial|estate|midc|phase|sector|opp|opposite|near|floor|building|bldg|complex|park|chowk|house|no\.?|block|village|tal|dist|district|colony|marg|area|cross|main|layout|city)\b/i;
const PIN = /\b[1-9]\d{2}\s?\d{3}\b/;
// Not anchored to a word: OCR often glues the label on ("GSTIN27AABCK1928F1Z8").
const GSTIN = /\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]/;
const digitsIn = (line: string) => (line.match(/\d/g) ?? []).length;
const isContactLine = (line: string) =>
  /@|www\.|https?:|^\s*(tel|mob|mobile|ph|phone|cell|fax|email|e-mail|web)\b/i.test(line) ||
  digitsIn(line) >= 9;

/** The GSTIN printed on the card, if one is there and valid. OCR splits and misreads, so spaces and dashes are ignored. */
export function gstinOnCard(lines: readonly string[]): string {
  for (const line of lines) {
    const compact = line.replace(/[\s\-:]/g, '').toUpperCase();
    const found = GSTIN.exec(compact)?.[0];
    if (found && isValidGstin(found)) return found;
  }
  return '';
}

/** The PIN code on the card: from a line that is not a phone number. */
export function pincodeOnCard(lines: readonly string[]): string {
  for (const line of lines) {
    if (digitsIn(line) > 8 || /@/.test(line)) continue;
    const found = PIN.exec(line)?.[0];
    if (found) return found.replace(/\s/g, '');
  }
  return '';
}

/** A piece of an address with a PIN taken out of it: no doubled spaces, no space before a comma, no comma at either end. */
function tidy(text: string): string {
  return text
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+,/g, ',')
    .replace(/^[,\s-]+|[,\s-]+$/g, '');
}

/** The street address: the lines of the card that read as one, in order, without the PIN code (it has a field of its own). */
export function addressOnCard(lines: readonly string[], fields: CardFields): string {
  const not = new Set(
    [fields.company, fields.name, fields.designation].filter(Boolean).map((v) => v.toLowerCase()),
  );
  const parts = lines
    .filter(
      (l) =>
        !not.has(l.toLowerCase()) && !isContactLine(l) && (ADDRESS_WORDS.test(l) || PIN.test(l)),
    )
    .map((l) => tidy(l.replace(PIN, '')))
    .filter(Boolean);
  return parts.join(', ');
}

/** The person on the card, as a line for the account's notes: "From the card: Asha Rao, Purchase manager, +919812345678, asha@x.com". */
export function contactNote(fields: CardFields, extra?: { phones?: string[] }): string {
  const phones = (extra?.phones ?? fields.phones).map((p) => (p.startsWith('+') ? p : `+${p}`));
  const bits = [fields.name, fields.designation, ...phones, fields.email].filter(Boolean);
  return bits.length ? `From the card: ${bits.join(', ')}` : '';
}

/** What each account field starts with after reading a card: the reader's best guess, which the person can change. */
export function accountInitialMapping(
  fields: CardFields,
  lines: readonly string[],
): Record<string, string> {
  return {
    name: fields.company,
    address: addressOnCard(lines, fields),
    city: fields.city,
    state: fields.state,
    billingPincode: pincodeOnCard(lines),
    gstin: gstinOnCard(lines),
    website: fields.website,
    notes: contactNote(fields),
  };
}

/**
 * The reviewed values as account fields. Only what was filled in is returned, so the form keeps what it already has for the rest. The notes
 * line is added after what is already in the notes, never over it.
 */
export function accountValuesFromMapping(
  mapping: Record<string, string>,
  existingNotes: string,
): Partial<AccountDraft> {
  const clean = (key: string) => (mapping[key] ?? '').trim();
  const out: Partial<AccountDraft> = {};
  if (clean('name')) out.name = clean('name');
  if (clean('address')) out.address = clean('address');
  if (clean('city')) out.city = clean('city');
  if (clean('state')) out.state = clean('state');
  if (clean('billingPincode'))
    out.billingPincode = clean('billingPincode').replace(/\D/g, '').slice(0, 6);
  if (clean('gstin')) out.gstin = clean('gstin').replace(/\s/g, '').toUpperCase();
  if (clean('website')) out.website = clean('website');
  if (clean('notes')) {
    const note = clean('notes');
    out.notes = existingNotes.includes(note)
      ? existingNotes
      : [existingNotes.trim(), note].filter(Boolean).join('\n');
  }
  return out;
}

/** The AI reader's card as the same fields. Its address is street and PIN together, so the PIN is taken out into its own field. */
export function accountValuesFromAiCard(
  card: {
    name?: string | null;
    designation?: string | null;
    company?: string | null;
    phones?: string[];
    email?: string | null;
    website?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
  },
  existingNotes: string,
): Partial<AccountDraft> {
  const address = (card.address ?? '').trim();
  const pin = PIN.exec(address)?.[0].replace(/\s/g, '') ?? '';
  const fields: CardFields = {
    phones: card.phones ?? [],
    name: card.name ?? '',
    designation: card.designation ?? '',
    company: card.company ?? '',
    email: card.email ?? '',
    website: card.website ?? '',
    city: card.city ?? '',
    state: card.state ?? '',
  };
  return accountValuesFromMapping(
    {
      name: fields.company,
      address: tidy(address.replace(PIN, '')),
      city: fields.city,
      state: fields.state,
      billingPincode: pin,
      website: fields.website,
      notes: contactNote(fields),
    },
    existingNotes,
  );
}
