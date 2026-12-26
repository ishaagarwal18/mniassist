import { Quotation } from '@autoreach/core/services/pipeline.service';

/**
 * The customer's quotations, newest first: those of the contacts given (the customer and the people of the same account), leaving out
 * the one being edited. Drafts come first (still being worked on), then by the day they were issued.
 */
export function customerQuotes(
  all: readonly Quotation[],
  contactIds: readonly string[],
  currentId: string | null,
): Quotation[] {
  const ids = new Set(contactIds.filter(Boolean));
  if (ids.size === 0) return [];
  const when = (q: Quotation) => (q.issuedAt ? Date.parse(q.issuedAt) : Number.POSITIVE_INFINITY);
  return all
    .filter((q) => !!q.contactId && ids.has(q.contactId) && q.id !== currentId)
    .sort((a, b) => when(b) - when(a));
}

/** What the customer's earlier quotations come to, by outcome, for the line at the top of the panel. */
export function historySummary(quotes: readonly Quotation[]): {
  won: number;
  open: number;
  lost: number;
} {
  let won = 0;
  let open = 0;
  let lost = 0;
  for (const q of quotes) {
    if (q.state === 'won') won++;
    else if (q.state === 'lost' || q.state === 'expired') lost++;
    else open++;
  }
  return { won, open, lost };
}
