import type { VoiceAnalysisField } from './voice-agent.service';

/**
 * The after-call fields a payment-reminder agent must declare so that what the customer says on the call is recorded as a promise to pay,
 * a claim of payment or a problem with the invoice. The keys are the ones the API reads (`PaymentPromiseCapture`); the API keeps the same list
 * for the built-in Payment collections agent and a test there keeps them in step with what it reads.
 */
export const PAYMENT_FIELDS: readonly VoiceAnalysisField[] = [
  {
    key: 'promise_date',
    label: 'Promised payment date',
    type: 'date',
    description: 'The day the customer says they will pay. Leave empty unless they named a day.',
  },
  {
    key: 'promise_amount',
    label: 'Promised amount (rupees)',
    type: 'number',
    description: 'Only when the customer named an amount.',
  },
  { key: 'promise_reason', label: 'Reason for the delay', type: 'text' },
  { key: 'payment_claimed', label: 'Says they already paid', type: 'boolean' },
  {
    key: 'payment_date',
    label: 'Date they paid',
    type: 'date',
    description: 'Only when the customer says they already paid.',
  },
  { key: 'payment_amount', label: 'Amount they paid (rupees)', type: 'number' },
  {
    key: 'payment_reference',
    label: 'Payment reference',
    type: 'text',
    description: 'The UTR or cheque number, if they gave one.',
  },
  { key: 'dispute', label: 'Disputes the invoice', type: 'boolean' },
  { key: 'dispute_reason', label: 'Reason for the dispute', type: 'text' },
  { key: 'wrong_person', label: 'Not the person who deals with it', type: 'boolean' },
  { key: 'needs_bank_details', label: 'Asks for the bank details', type: 'boolean' },
];

/** The most fields an agent's analysis can have (the API's limit). */
export const MAX_ANALYSIS_FIELDS = 20;

/** The payment fields this agent does not declare yet. A field with the same key but another type is left alone and reported by `clashing`. */
export function missingPaymentFields(fields: readonly VoiceAnalysisField[]): VoiceAnalysisField[] {
  const have = new Set(fields.map((f) => f.key.trim()));
  return PAYMENT_FIELDS.filter((f) => !have.has(f.key)).map((f) => ({ ...f, choices: null }));
}

/** Payment keys the agent already uses for a different type of value: the call would record nothing from them. */
export function clashingPaymentFields(fields: readonly VoiceAnalysisField[]): string[] {
  return PAYMENT_FIELDS.filter((p) =>
    fields.some((f) => f.key.trim() === p.key && f.type !== p.type),
  ).map((p) => p.key);
}

/** The fields with the missing payment ones added, or null when none are missing or they would not fit. */
export function withPaymentFields(
  fields: readonly VoiceAnalysisField[],
): VoiceAnalysisField[] | null {
  const missing = missingPaymentFields(fields);
  if (missing.length === 0 || fields.length + missing.length > MAX_ANALYSIS_FIELDS) return null;
  return [...fields, ...missing];
}
