/** Indian digit grouping — 8,40,000 not 840,000. */
export function inr(paise: number, opts: { paise?: boolean } = {}): string {
  const rupees = opts.paise === false ? paise : paise / 100;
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
  const sign = rupees < 0 ? '-' : '';
  const abs = Math.abs(rupees);
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`;
  return inr(rupees, { paise: false });
}

export function count(n: number): string {
  return n.toLocaleString('en-IN');
}

export function pct(part: number, whole: number, dp = 1): string {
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

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * A phone number shown with exactly one leading "+". Stored numbers come both ways ("+91 98200 00001"
 * as E.164, "919820000001" as a WhatsApp id), so adding "+" blindly showed "++91" in the contacts list.
 */
export function withPlus(phone: string | null | undefined): string {
  const v = (phone ?? '').trim().replace(/^\++/, '');
  return v ? '+' + v : '';
}
