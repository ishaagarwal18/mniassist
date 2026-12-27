import type { ApplyBankMatchItem, BankMatchDto } from '@autoreach/api/automation';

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
