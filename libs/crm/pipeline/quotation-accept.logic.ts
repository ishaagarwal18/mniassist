/** What the customer accepted of one quoted line: whether it is taken at all, and how many (typed). */
export interface LinePick {
  readonly on: boolean;
  readonly qty: string;
}

export interface QuotedLine {
  readonly id?: string;
  readonly quantity?: number;
}

/** Every line ticked at its quoted quantity, to start from. */
export function defaultPicks(lines: readonly QuotedLine[]): Record<string, LinePick> {
  const picks: Record<string, LinePick> = {};
  for (const l of lines) if (l.id) picks[l.id] = { on: true, qty: String(l.quantity ?? 1) };
  return picks;
}

/** The quantity taken of a line: its typed number, within 0 and what was quoted. */
export function takenQuantity(line: QuotedLine, pick: LinePick | undefined): number {
  if (!pick?.on) return 0;
  const n = Number(pick.qty);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, line.quantity ?? n);
}

/**
 * The accepted lines to send with "Create sales order": undefined when every line is taken as quoted (the order is the whole
 * quotation), else each line with its quantity (lines not taken left out).
 */
export function acceptedLinesOf(
  lines: readonly QuotedLine[],
  picks: Record<string, LinePick>,
): { lineId: string; quantity: number }[] | undefined {
  const taken = lines
    .filter((l) => !!l.id)
    .map((l) => ({
      lineId: l.id!,
      quantity: takenQuantity(l, picks[l.id!]),
      quoted: l.quantity ?? 0,
    }));
  if (taken.every((t) => t.quantity === t.quoted)) return undefined;
  return taken.filter((t) => t.quantity > 0).map(({ lineId, quantity }) => ({ lineId, quantity }));
}
