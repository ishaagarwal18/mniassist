/**
 * Rupees as staff type them ("25000", "25,000", "₹ 25,000.50") to paise. Blank is null (no amount); anything else unreadable is
 * undefined.
 */
export function parseRupees(text: string): number | null | undefined {
  const t = text.replace(/[₹,\s]/g, '');
  if (t === '') return null;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(t)) return undefined;
  return Math.round(Number(t) * 100);
}

/** ₹1,850 or ₹1,850.50, Indian grouping. */
export function rupees(paise: number): string {
  const r = paise / 100;
  if (!Number.isFinite(r)) return '–';
  return (
    '₹' +
    r.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(r) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}
