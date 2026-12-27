import { describe, expect, it } from 'vitest';
import type { BankMatchDto } from '@autoreach/api/automation';
import { basisText, chosenMatches, rupeesText } from './bank-statement.logic';

const match = (claimId: string, over: Partial<BankMatchDto> = {}): BankMatchDto => ({
  claimId,
  invoiceNumber: 'INV-' + claimId,
  customerName: 'Acme',
  amountDueInPaise: 100_00,
  basis: 'InvoiceAndAmount',
  isSafe: true,
  row: 2,
  creditDate: '2026-12-05',
  amountInPaise: 100_00,
  narration: 'NEFT',
  reference: 'N1',
  ...over,
});

describe('bank statement matches', () => {
  it('sends only the ticked matches, with the credit details', () => {
    const chosen = chosenMatches([match('a'), match('b', { reference: null, creditDate: null })], {
      a: false,
      b: true,
    });
    expect(chosen).toEqual([
      { claimId: 'b', creditDate: null, amountInPaise: 100_00, reference: null },
    ]);
    expect(chosenMatches([match('a')], {})).toEqual([]);
  });

  it('writes amounts in rupees and says why a credit was paired', () => {
    expect(rupeesText(12_500_00)).toBe('₹12,500');
    expect(rupeesText(NaN)).toBe('–');
    expect(basisText('Reference')).toContain('reference');
    expect(basisText('InvoiceDifferentAmount')).toContain('check');
  });
});
