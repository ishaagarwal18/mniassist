import { describe, expect, it } from 'vitest';

import {
  clashingPaymentFields,
  missingPaymentFields,
  PAYMENT_FIELDS,
  withPaymentFields,
} from './payment-fields';
import type { VoiceAnalysisField } from './voice-agent.service';

const own = (key: string, type: VoiceAnalysisField['type'] = 'text'): VoiceAnalysisField => ({
  key,
  label: key,
  type,
});

describe('payment follow-up fields', () => {
  it('declares the eleven keys the API reads, each valid for the API', () => {
    expect(PAYMENT_FIELDS.map((f) => f.key).sort()).toEqual(
      [
        'promise_date',
        'promise_amount',
        'promise_reason',
        'payment_claimed',
        'payment_date',
        'payment_amount',
        'payment_reference',
        'dispute',
        'dispute_reason',
        'wrong_person',
        'needs_bank_details',
      ].sort(),
    );
    for (const f of PAYMENT_FIELDS) {
      expect(f.key).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
      expect(f.label.length).toBeLessThanOrEqual(80);
      expect((f.description ?? '').length).toBeLessThanOrEqual(300);
    }
  });

  it('adds all of them to an agent that has none, after its own fields', () => {
    const result = withPaymentFields([own('lead_quality')])!;
    expect(result.length).toBe(12);
    expect(result[0].key).toBe('lead_quality');
  });

  it('adds only the ones that are missing and never twice', () => {
    const start = [own('dispute', 'boolean'), own(' promise_date ', 'date')];
    expect(missingPaymentFields(start).map((f) => f.key)).not.toContain('dispute');
    expect(missingPaymentFields(start).map((f) => f.key)).not.toContain('promise_date');
    const once = withPaymentFields(start)!;
    expect(withPaymentFields(once)).toBeNull();
    expect(new Set(once.map((f) => f.key.trim())).size).toBe(once.length);
  });

  it('adds nothing when they would not fit in the 20 fields an agent can have', () => {
    const full = Array.from({ length: 12 }, (_, i) => own('f' + i));
    expect(withPaymentFields(full)).toBeNull();
  });

  it('reports a payment key the agent already uses for another type of value', () => {
    expect(clashingPaymentFields([own('dispute', 'text'), own('promise_date', 'date')])).toEqual([
      'dispute',
    ]);
  });
});
