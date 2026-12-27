import type {
  ApplyBankMatchItem,
  BankColumnsDto,
  BankMatchDto,
  BankStatementShapeDto,
} from '@autoreach/api/automation';

/** Rupees from paise, the way the screen shows them. */
export function rupeesText(paise: number): string {
  if (!Number.isFinite(paise)) return '–';
  return '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

/** Why a credit was paired with an invoice, in words. */
export function basisText(basis: BankMatchDto['basis']): string {
  switch (basis) {
    case 'Reference':
      return "Carries the customer's reference";
    case 'InvoiceAndAmount':
      return 'Names the invoice, same amount';
    case 'AmountOnly':
      return 'Same amount, nothing else fits';
    default:
      return 'Names the invoice, different amount: check it';
  }
}

/** What to send for the ticked matches, each once. */
export function chosenMatches(
  matches: readonly BankMatchDto[],
  ticked: Readonly<Record<string, boolean>>,
): ApplyBankMatchItem[] {
  return matches
    .filter((m) => ticked[m.claimId])
    .map((m) => ({
      claimId: m.claimId,
      creditDate: m.creditDate ?? null,
      amountInPaise: m.amountInPaise,
      reference: m.reference ?? null,
    }));
}

/** The columns the person has chosen, as the dialog holds them: every number is a column position, -1 for none. */
export type ColumnsForm = Omit<BankColumnsDto, 'dateFormat'> & { dateFormat: string };

/** Whether the statement has a separate money-in column, or one Amount column with a Dr/Cr column beside it. */
export function usesAmountColumn(form: Pick<ColumnsForm, 'credit' | 'amount'>): boolean {
  return form.credit < 0 && form.amount >= 0;
}

/** A key that stands for one bank's layout, so the choice made for it can be offered again next time. */
export function layoutKey(columns: readonly string[]): string {
  return columns.map((c) => c.trim().toLowerCase()).join('|');
}

/** The form to start from: what was chosen last time for this layout, else what was recognised, else nothing chosen. */
export function startingColumns(
  shape: BankStatementShapeDto,
  saved: ColumnsForm | null,
): { form: ColumnsForm; source: 'saved' | 'detected' | 'none' } {
  const within = (c: ColumnsForm) =>
    [c.date, c.narration, c.reference, c.credit, c.amount, c.kind].every(
      (i) => i < shape.columns.length,
    );
  if (saved && within(saved))
    return { form: { ...saved, headerRow: shape.headerRow }, source: 'saved' };
  if (shape.detected) {
    return {
      form: { ...shape.detected, dateFormat: shape.detected.dateFormat ?? '' },
      source: 'detected',
    };
  }
  return {
    form: {
      headerRow: shape.headerRow,
      date: -1,
      narration: -1,
      reference: -1,
      credit: -1,
      amount: -1,
      kind: -1,
      dateFormat: '',
    },
    source: 'none',
  };
}

/** Why the chosen columns cannot be used yet, or null when they can. */
export function columnsProblem(form: ColumnsForm): string | null {
  if (form.date < 0) return 'Choose the date column.';
  if (form.credit < 0 && form.amount < 0) return 'Choose the column for money coming in.';
  if (form.credit < 0 && form.kind < 0) {
    return 'With one Amount column, choose the Dr/Cr column that says which rows are credits.';
  }
  return null;
}

/** What is sent for the chosen columns. */
export function columnsInput(form: ColumnsForm): BankColumnsDto {
  const amountColumn = usesAmountColumn(form);
  return {
    ...form,
    amount: amountColumn ? form.amount : -1,
    kind: amountColumn ? form.kind : -1,
    dateFormat: form.dateFormat || null,
  };
}
