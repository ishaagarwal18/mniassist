/**
 * Remembering how a person laid out a grid: the order of its columns and which ones they hid. Pure helpers, so the rules can be
 * checked without drawing a grid; the grid directive (grid.ts) reads and writes it.
 */

export interface GridLayout {
  /** Column keys, left to right. */
  readonly order: readonly string[];
  /** Column keys the person hid. */
  readonly hidden: readonly string[];
  /** Column keys that start hidden which the person chose to show. */
  readonly shown: readonly string[];
}

/** What a column is called in the saved layout: its field, else its header text. Columns with neither (action buttons) have no key. */
export function columnKey(col: { field?: string; headerText?: string }): string | null {
  const key = (col.field || col.headerText || '').trim();
  return key || null;
}

/** The layout as text to keep; null when it holds nothing worth keeping. */
export function serializeLayout(layout: GridLayout): string {
  return JSON.stringify({ order: layout.order, hidden: layout.hidden, shown: layout.shown });
}

/** A kept layout, or null when there is none or it is not one. */
export function parseLayout(text: string | null): GridLayout | null {
  if (!text) return null;
  try {
    const raw = JSON.parse(text) as { order?: unknown; hidden?: unknown; shown?: unknown };
    const strings = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    return { order: strings(raw.order), hidden: strings(raw.hidden), shown: strings(raw.shown) };
  } catch {
    return null;
  }
}

/** Whether two layouts are the same, so the defaults are not kept as a choice. */
export function sameLayout(a: GridLayout, b: GridLayout): boolean {
  return (
    a.order.length === b.order.length &&
    a.order.every((k, i) => k === b.order[i]) &&
    [...a.hidden].sort().join('\u0000') === [...b.hidden].sort().join('\u0000') &&
    [...a.shown].sort().join('\u0000') === [...b.shown].sort().join('\u0000')
  );
}

/**
 * The columns in the saved order. Columns the saved order knows go in that order; ones it does not know (added since) follow them,
 * in their own order. Columns with no key (action buttons) keep the place they have.
 */
export function arrange<T>(
  columns: readonly T[],
  keyOf: (c: T) => string | null,
  saved: readonly string[],
): T[] {
  const rank = new Map(saved.map((k, i) => [k, i] as const));
  const keyed = columns.filter((c) => keyOf(c) !== null);
  const known = keyed
    .filter((c) => rank.has(keyOf(c)!))
    .sort((x, y) => rank.get(keyOf(x)!)! - rank.get(keyOf(y)!)!);
  const unknown = keyed.filter((c) => !rank.has(keyOf(c)!));
  const queue = [...known, ...unknown];
  return columns.map((c) => (keyOf(c) === null ? c : queue.shift()!));
}

/** The keys to hide now: those the person hid that this grid still has. */
export function keysToHide(current: readonly string[], hidden: readonly string[]): string[] {
  const have = new Set(current);
  return hidden.filter((k) => have.has(k));
}
