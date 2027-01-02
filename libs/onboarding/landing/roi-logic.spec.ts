import { describe, expect, it } from 'vitest';
import { RoiInputs, roiEstimate, roiMessage } from './roi-logic';

const inputs: RoiInputs = {
  callsPerMonth: 1000,
  averageCallMinutes: 3,
  staffMinutesPerCall: 6,
  staffCostPerHour: 300,
  aiHandledPercent: 70,
  aiPricePerMinute: 2,
  planFeePerMonth: 9999,
};

describe('ROI estimate', () => {
  it('weighs the staff time the AI-handled calls save against AI minutes and the plan', () => {
    expect(roiEstimate(inputs)).toEqual({
      aiHandledCalls: 700,
      staffHoursSaved: 70,
      staffCostSaved: 21_000,
      aiMinutes: 3000,
      aiCallCost: 6000,
      planFee: 9999,
      monthlySaving: 5001,
      returnMultiple: 1.3,
      breakEvenCalls: 667,
    });
  });

  it('shows nothing until the visitor enters the AI rate', () => {
    expect(roiEstimate({ ...inputs, aiPricePerMinute: null })).toBeNull();
    expect(roiEstimate({ ...inputs, aiPricePerMinute: -1 })).toBeNull();
  });

  it('gives the calls a month that cover the plan', () => {
    const atFour = { ...inputs, aiPricePerMinute: 4 };
    expect(roiEstimate(atFour)!.breakEvenCalls).toBe(1111);
    expect(roiEstimate({ ...atFour, callsPerMonth: 1111 })!.monthlySaving).toBeGreaterThanOrEqual(
      0,
    );
    expect(roiEstimate({ ...atFour, callsPerMonth: 1100 })!.monthlySaving).toBeLessThan(0);
    expect(roiEstimate({ ...inputs, aiPricePerMinute: 7 })!.breakEvenCalls).toBeNull();
  });

  it('can come out negative, and keeps silly inputs in range', () => {
    expect(roiEstimate({ ...inputs, callsPerMonth: 10 })!.monthlySaving).toBeLessThan(0);
    const wild = roiEstimate({ ...inputs, aiHandledPercent: 250, staffMinutesPerCall: -5 })!;
    expect(wild.aiHandledCalls).toBe(1000);
    expect(wild.staffHoursSaved).toBe(0);
  });
});

describe('ROI estimate message', () => {
  it('carries the figures the visitor saw', () => {
    const message = roiMessage(inputs, roiEstimate(inputs)!, 'Pro');
    expect(message).toContain('Calls a month: 1,000, 3 minutes each');
    expect(message).toContain('Plan: Pro');
    expect(message).toContain('Staff time freed: 70 hours a month');
    expect(message).toContain('Net saving: ₹5,001 a month, excluding GST');
  });

  it('says cost, not saving, when the estimate is negative', () => {
    const small = { ...inputs, callsPerMonth: 10 };
    const message = roiMessage(small, roiEstimate(small)!, 'Pro');
    expect(message).toContain('Net cost: ₹');
    expect(message).not.toContain('-');
  });
});
