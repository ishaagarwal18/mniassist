/**
 * Turns the text an OCR engine read off a visiting card into contact fields. Plain rules, no network: the free alternative to
 * reading the card with the AI service. The result is a suggestion the person checks before saving, so it prefers leaving a field
 * empty to guessing wrong.
 */

export interface CardFields {
  /** Numbers in international form without a plus, mobiles first. */
  phones: string[];
  name: string;
  designation: string;
  company: string;
  email: string;
  website: string;
  city: string;
  state: string;
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/;
const PHONE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const PIN = /\b[1-9]\d{2}\s?\d{3}\b/;

const DESIGNATION =
  /\b(manager|director|engineer|ceo|cto|cfo|coo|founder|co-founder|proprietor|partner|owner|head|executive|officer|president|vice president|vp|gm|agm|dgm|md|chairman|consultant|supervisor|lead|sales|marketing|purchase|procurement|service|technical|proprietor|associate|assistant|analyst|architect|designer)\b/i;

const COMPANY =
  /\b(pvt|private|ltd|limited|llp|inc|corporation|corp|industries|industry|enterprises|enterprise|engineering|engineers|automation|systems|solutions|technologies|technology|works|traders|trading|associates|controls|electricals|electric|electronics|motors|pumps|machines|machinery|tools|instruments|infra|projects|group|co\.|company|agencies|services)\b/i;

const STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Delhi',
  'Jammu and Kashmir',
  'Chandigarh',
  'Puducherry',
];

/** A letter of any script: Latin, Devanagari (Hindi, Marathi) or Gujarati. */
const LETTER = /[A-Za-z\u0900-\u097F\u0A80-\u0AFF]/;

function cleanPhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]/.test(digits)) return '91' + digits;
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2)))
    return digits;
  // Landlines and foreign numbers: keep, when the length is plausible.
  if (digits.length >= 10 && digits.length <= 13) return digits;
  return null;
}

const isMobile = (n: string) => n.length === 12 && n.startsWith('91') && /^[6-9]/.test(n.slice(2));

const titleCase = (s: string) =>
  s === s.toUpperCase() && /[A-Z]/.test(s)
    ? s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase())
    : s;

/** The non-empty lines of the OCR text, tidied, in reading order: what the person picks from when mapping a card. */
export function cardLines(text: string): string[] {
  return (text || '')
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/[|_•·]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((l) => l.length > 1);
}

const TLD = /(?:com|in|co\.in|net|org|io|biz|info|edu|gov|co)/;
const EMAIL_STRICT = new RegExp(
  `^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.${TLD.source}$`,
);

/** OCR slips in an address: a dash or comma for the last dot, spaces round the @ or the dots. */
function repairAddress(raw: string): string {
  let a = raw
    .replace(/\s*@\s*/g, '@')
    .replace(/\s*\.\s*/g, '.')
    .replace(/,(?=[A-Za-z]{2,4}$)/, '.');
  // "name@company-in" is "name@company.in": the last dash before a known ending was a dot
  a = a.replace(new RegExp(`-(${TLD.source})$`, 'i'), '.$1');
  return a.replace(/[.,;:]+$/, '').toLowerCase();
}

const ENDS_WITH_TLD = new RegExp(`\\.${TLD.source}$`);

/** The pieces of a read worth searching for an address: each line, and each line joined to the next (a long address wraps). */
function pieces(text: string): { singles: string[]; joined: string[] } {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  // A line that already ends in a complete address ("…co.in") is not the start of one that wraps.
  const joined = lines
    .slice(1)
    .map((l, i) =>
      ENDS_WITH_TLD.test(lines[i].toLowerCase().replace(/[\s.,;:]+$/, '')) ? '' : lines[i] + l,
    )
    .filter(Boolean);
  return { singles: lines, joined };
}

/** Every email-shaped piece in a text, repaired and checked. */
function emailsIn(text: string): string[] {
  const { singles, joined } = pieces(text);
  const search = (list: string[]) => {
    const found = new Set<string>();
    for (const piece of list) {
      for (const m of piece.matchAll(
        /[A-Za-z0-9._%+-]+\s*@\s*[A-Za-z0-9-]+(?:\s*[.-]\s*[A-Za-z0-9-]+)+/g,
      )) {
        const fixed = repairAddress(m[0]);
        if (EMAIL_STRICT.test(fixed)) found.add(fixed);
      }
    }
    return [...found];
  };
  // Lines run together are only a second chance, for an address that wrapped: a whole address on one line comes first.
  const whole = search(singles);
  return whole.length ? whole : search(joined);
}

/** Every web address in a text, repaired, checked and without the scheme. */
function websitesIn(text: string): string[] {
  const { singles, joined } = pieces(text);
  const search = (list: string[]) => {
    const found = new Set<string>();
    for (const piece of list) {
      const clean = piece.replace(EMAIL, ' ');
      for (const m of clean.matchAll(
        /\b(?:https?:\/\/)?www\s*\.\s*[A-Za-z0-9-]+(?:\s*[.-]\s*[A-Za-z0-9-]+)*/gi,
      )) {
        const fixed = repairAddress(m[0])
          .replace(/^https?:\/\//, '')
          .replace(/^www-/, 'www.');
        if (/^www\.[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(fixed) && ENDS_WITH_TLD.test(fixed))
          found.add(fixed);
      }
    }
    return [...found];
  };
  const whole = search(singles);
  return whole.length ? whole : search(joined);
}

/** The value most reads agree on; on a tie the longer one, so a half-read copy loses to a whole one. */
function bestOf(perRead: string[][]): string {
  const votes = new Map<string, number>();
  for (const read of perRead) for (const v of read) votes.set(v, (votes.get(v) ?? 0) + 1);
  const ranked = [...votes.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
  return ranked[0]?.[0] ?? '';
}

/** Whether a line reads like words: mostly letters, and mostly words of three letters or more. Junk from a bad photo does not. */
function readsLikeWords(line: string): boolean {
  const compact = line.replace(/\s/g, '');
  if (!compact) return false;
  const letters = (compact.match(/[\p{L}\p{M}]/gu) ?? []).length;
  const tokens = line.split(/\s+/);
  const wordy = tokens.filter((t) => (t.match(/[\p{L}\p{M}]/gu) ?? []).length >= 3).length;
  return letters / compact.length >= 0.85 && wordy / tokens.length >= 0.6;
}

/**
 * `text` is the main read (lines in order). `alternates` are other reads of the same card, for example the sparse-text pass, which
 * often gets an email or web address right where the line pass slipped; numbers, emails and web addresses are taken from all of them.
 * `reliable` is the part of the main read the engine was sure of: name, job title, company and place come only from it, because a
 * badly read line makes a confident-looking wrong answer, where an address or number can be checked against its own shape.
 */
export function parseCardText(
  text: string,
  alternates: readonly string[] = [],
  reliable: string = text,
): CardFields {
  const out: CardFields = {
    phones: [],
    name: '',
    designation: '',
    company: '',
    email: '',
    website: '',
    city: '',
    state: '',
  };
  const textLines = cardLines(reliable);
  const used = new Set<number>();

  // Emails and web addresses: the best of every read, repaired.
  const all = [text, ...alternates];
  out.email = bestOf(all.map(emailsIn));
  out.website = bestOf(all.map(websitesIn));

  // Numbers: from every read, mobiles first.
  const found: string[] = [];
  const phonesIn = (line: string): string[] => {
    const scrubbed = line.replace(EMAIL, ' ').replace(PIN, (m) => (line.length > 12 ? ' ' : m));
    return (scrubbed.match(PHONE) ?? []).map(cleanPhone).filter((n): n is string => !!n);
  };
  for (const read of all) {
    for (const line of cardLines(read)) {
      for (const n of phonesIn(line)) if (!found.includes(n)) found.push(n);
    }
  }
  out.phones = [...found.filter(isMobile), ...found.filter((n) => !isMobile(n))];

  // Lines taken by an address or a number are not a name, a job title or a company.
  textLines.forEach((line, i) => {
    const flat = line.replace(/\s*([@.])\s*/g, '$1').toLowerCase();
    if (
      (out.email && flat.includes(out.email)) ||
      (out.website && flat.includes(out.website)) ||
      EMAIL.test(line) ||
      /\bwww\b/i.test(line) ||
      phonesIn(line).length > 0
    ) {
      used.add(i);
    }
  });

  const rest = textLines.map((l, i) => ({ l, i })).filter(({ i }) => !used.has(i));

  const design = rest.find(
    ({ l }) => DESIGNATION.test(l) && l.length <= 60 && !COMPANY.test(l) && readsLikeWords(l),
  );
  if (design) {
    out.designation = titleCase(design.l);
    used.add(design.i);
  }

  const company = rest.find(
    ({ l, i }) => !used.has(i) && COMPANY.test(l) && l.length <= 80 && readsLikeWords(l),
  );
  if (company) {
    out.company = titleCase(company.l.replace(/\s*[,.]+$/, ''));
    used.add(company.i);
  }

  const looksLikeName = (l: string) => {
    const words = l.replace(/^(mr|mrs|ms|dr|er|shri|smt)\.?\s+/i, '').split(' ');
    return (
      words.length >= 2 &&
      words.length <= 4 &&
      !/\d/.test(l) &&
      !/[@/:]/.test(l) &&
      words.every((w) => w.length >= 1 && LETTER.test(w)) &&
      !COMPANY.test(l) &&
      readsLikeWords(l)
    );
  };
  const name = textLines
    .map((l, i) => ({ l, i }))
    .find(({ l, i }) => !used.has(i) && looksLikeName(l));
  if (name) {
    out.name = titleCase(name.l.replace(/^[^\p{L}]+/u, ''));
    used.add(name.i);
  }

  const address = textLines.join(' ');
  const state = STATES.find((s) => new RegExp(`\\b${s}\\b`, 'i').test(address));
  if (state) out.state = state;

  // The city is the word just before the pin code, or before the state.
  const beforePin = /([A-Za-z][A-Za-z .]{2,24}?)\s*[-,]?\s*[1-9]\d{2}\s?\d{3}\b/.exec(address);
  const beforeState = state
    ? new RegExp(`([A-Za-z][A-Za-z .]{2,24}?)\\s*[,-]?\\s*${state}`, 'i').exec(address)
    : null;
  const cityRaw = (beforePin ?? beforeState)?.[1]?.trim().split(/[,]/).pop()?.trim() ?? '';
  const city = cityRaw.split(' ').slice(-2).join(' ');
  if (city && !STATES.some((s) => s.toLowerCase() === city.toLowerCase()) && !/\d/.test(city)) {
    out.city = titleCase(city);
  }

  return out;
}
