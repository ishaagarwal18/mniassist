/** What stands where a number is missing or cannot be worked out. */
export const NO_VALUE = '–';

/** Indian digit grouping — 8,40,000 not 840,000. */
export function inr(paise: number, opts: { paise?: boolean } = {}): string {
  const rupees = opts.paise === false ? paise : paise / 100;
  // A missing or broken number reads as a dash, never "₹NaN".
  if (!Number.isFinite(rupees)) return NO_VALUE;
  const whole = Math.abs(rupees) >= 100 || Number.isInteger(rupees);
  // The sign goes before the symbol, "-₹42.50", not between them.
  const shown = Math.abs(rupees).toLocaleString('en-IN', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
  return (rupees < 0 && Number(shown.replace(/,/g, '')) !== 0 ? '-' : '') + '₹' + shown;
}

/** ₹42.6L / ₹1.42 Cr — how Indian B2B actually writes deal values. */
export function inrCompact(rupees: number): string {
  if (!Number.isFinite(rupees)) return NO_VALUE;
  const sign = rupees < 0 ? '-' : '';
  const abs = Math.abs(rupees);
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`;
  return inr(rupees, { paise: false });
}

export function count(n: number): string {
  if (!Number.isFinite(n)) return NO_VALUE;
  return n.toLocaleString('en-IN');
}

export function pct(part: number, whole: number, dp = 1): string {
  if (!Number.isFinite(part) || !Number.isFinite(whole)) return NO_VALUE;
  if (!whole) return '0%';
  return `${((part / whole) * 100).toFixed(dp)}%`;
}

/** "3h 48m" — the service-window countdown. */
export function untilLabel(expiresAt: Date | null, now = new Date()): string | null {
  if (!expiresAt) return null;
  const ms = expiresAt.getTime() - now.getTime();
  if (ms <= 0) return null;
  const mins = Math.floor(ms / 60_000);
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

/** The first letter or digit of a word, whole: an emoji (two UTF-16 units) is never cut in half or used as an initial. */
function firstLetter(word: string): string {
  for (const ch of word) if (/[\p{L}\p{N}]/u.test(ch)) return ch;
  return '';
}

/** Up to two initials from the first two words with a letter in them: "Shyamal 😎" is "S", not "S�". */
export function initials(name: string | null | undefined): string {
  const letters = (name ?? '').split(/\s+/).map(firstLetter).filter(Boolean).join('');
  return Array.from(letters).slice(0, 2).join('').toUpperCase();
}

/**
 * The letters in a round avatar. "first-two": the first letters of the first two words (Asha Kumar Patel is AK);
 * "first-last": of the first and last word (AP). A single word gives its first two letters (Pushpendra is PU).
 * Emoji are never cut in half and never used as an initial.
 */
export function avatarInitials(
  name: string | null | undefined,
  mode: 'first-two' | 'first-last' = 'first-two',
): string {
  const words = (name ?? '').split(/\s+/).filter((w) => firstLetter(w));
  if (!words.length) return '';
  if (words.length === 1) {
    return Array.from(words[0])
      .filter((ch) => firstLetter(ch))
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
  const second = mode === 'first-last' ? words[words.length - 1] : words[1];
  return (firstLetter(words[0]) + firstLetter(second)).toUpperCase();
}

/** The single letter for a round avatar. */
export function initial(name: string | null | undefined): string {
  return Array.from(initials(name))[0] ?? '';
}

/**
 * A phone number shown with exactly one leading "+". Stored numbers come both ways ("+91 98200 00001"
 * as E.164, "919820000001" as a WhatsApp id), so adding "+" blindly showed "++91" in the contacts list.
 */
export function withPlus(phone: string | null | undefined): string {
  const v = (phone ?? '').trim().replace(/^\++/, '');
  return v ? '+' + v : '';
}
