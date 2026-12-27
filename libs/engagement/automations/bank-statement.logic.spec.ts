import { describe, expect, it } from 'vitest';
import type { BankMatchDto } from '@autoreach/api/automation';
import type { BankStatementShapeDto } from '@autoreach/api/automation';
import {
  basisText,
  chosenMatches,
  columnsInput,
  columnsProblem,
  layoutKey,
  rupeesText,
  startingColumns,
  usesAmountColumn,
  type ColumnsForm,
} from './bank-statement.logic';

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

const shape = (over: Partial<BankStatementShapeDto> = {}): BankStatementShapeDto => ({
  headerRow: 2,
  columns: ['Posted', 'Details', 'Dr', 'Cr', 'Ref'],
  sample: [],
  detected: null,
  dateFormats: ['dd/MM/yyyy', 'MM/dd/yyyy'],
  problems: [],
  ...over,
});

const form = (over: Partial<ColumnsForm> = {}): ColumnsForm => ({
  headerRow: 2,
  date: 0,
  narration: 1,
  reference: 4,
  credit: 3,
  amount: -1,
  kind: -1,
  dateFormat: '',
  ...over,
});

describe('choosing the columns of a bank statement', () => {
  it('starts from what was chosen last time, else what was recognised, else nothing', () => {
    const saved = form({ dateFormat: 'MM/dd/yyyy' });
    expect(startingColumns(shape(), saved)).toMatchObject({ source: 'saved' });
    expect(startingColumns(shape(), saved).form.dateFormat).toBe('MM/dd/yyyy');
    const detected = { ...form(), dateFormat: null };
    expect(startingColumns(shape({ detected }), null)).toMatchObject({ source: 'detected' });
    expect(startingColumns(shape(), null)).toMatchObject({ source: 'none' });
    expect(startingColumns(shape(), null).form.date).toBe(-1);
  });

  it('ignores a saved choice that points past the columns this statement has', () => {
    expect(startingColumns(shape({ columns: ['A', 'B'] }), form()).source).toBe('none');
  });

  it('says what is missing before the columns can be used', () => {
    expect(columnsProblem(form({ date: -1 }))).toContain('date');
    expect(columnsProblem(form({ credit: -1, amount: -1 }))).toContain('money');
    expect(columnsProblem(form({ credit: -1, amount: 2, kind: -1 }))).toContain('Dr/Cr');
    expect(columnsProblem(form())).toBeNull();
    expect(columnsProblem(form({ credit: -1, amount: 2, kind: 3 }))).toBeNull();
  });

  it('sends only the money columns in use and no date format when the usual ones will do', () => {
    expect(columnsInput(form({ amount: 2, kind: 3 }))).toMatchObject({
      credit: 3,
      amount: -1,
      kind: -1,
      dateFormat: null,
    });
    expect(
      columnsInput(form({ credit: -1, amount: 2, kind: 3, dateFormat: 'MM/dd/yyyy' })),
    ).toMatchObject({
      credit: -1,
      amount: 2,
      kind: 3,
      dateFormat: 'MM/dd/yyyy',
    });
    expect(usesAmountColumn({ credit: -1, amount: 2 })).toBe(true);
    expect(usesAmountColumn({ credit: 3, amount: -1 })).toBe(false);
  });

  it('keys a bank layout by its heading names, ignoring case and spacing', () => {
    expect(layoutKey([' Date ', 'Narration'])).toBe(layoutKey(['date', 'narration']));
    expect(layoutKey(['Date', 'Narration'])).not.toBe(layoutKey(['Narration', 'Date']));
  });
});
