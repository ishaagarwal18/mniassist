/** A local date (yyyy-mm-dd) some days or years later. */
export function addToDate(iso: string, days: number, years = 0): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setFullYear(d.getFullYear() + years);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today in the browser's own calendar (yyyy-mm-dd). */
export const localToday = (): string => addToDate(new Date().toLocaleDateString('en-CA'), 0);
