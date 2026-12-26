import { Quotation } from '@autoreach/core/services/pipeline.service';
import { customerQuotes, historySummary } from './customer-quotes.logic';

const q = (
  id: string,
  contactId: string,
  state: Quotation['state'],
  issuedAt?: string,
): Quotation => ({
  id,
  reference: id,
  revision: 0,
  state,
  totalInPaise: 100,
  currency: 'INR',
  exchangeRate: 1,
  daysSinceIssue: 0,
  contactId,
  issuedAt,
});

describe('customer quotation history', () => {
  const all = [
    q('a', 'c1', 'won', '2026-01-10T00:00:00Z'),
    q('b', 'c2', 'lost', '2026-03-10T00:00:00Z'),
    q('c', 'c9', 'issued', '2026-04-10T00:00:00Z'),
    q('d', 'c1', 'draft'),
    q('e', 'c1', 'issued', '2026-02-01T00:00:00Z'),
  ];

  it('lists the quotations of the customer and their account, drafts first then newest', () => {
    expect(customerQuotes(all, ['c1', 'c2'], null).map((x) => x.id)).toEqual(['d', 'b', 'e', 'a']);
  });

  it('leaves out the quotation being edited and shows nothing without a customer', () => {
    expect(customerQuotes(all, ['c1'], 'd').map((x) => x.id)).toEqual(['e', 'a']);
    expect(customerQuotes(all, [], null)).toEqual([]);
  });

  it('counts won, open and lost or expired', () => {
    expect(historySummary(customerQuotes(all, ['c1', 'c2'], null))).toEqual({
      won: 1,
      open: 2,
      lost: 1,
    });
  });
});
