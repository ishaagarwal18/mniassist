import { count, inr } from '@autoreach/core/util/format';

/** What a prospect enters on the ROI calculator. */
export interface RoiInputs {
  /** Calls a month an AI agent could take: enquiries, service requests, reminders, payment follow-ups. */
  callsPerMonth: number;
  /** Average length of one of those calls, in minutes. */
  averageCallMinutes: number;
  /** A person's time per call, talking and noting it down, in minutes. */
  staffMinutesPerCall: number;
  /** What an hour of that person's time costs, in rupees (salary and overheads). */
  staffCostPerHour: number;
  /** Share of the calls the AI handles to the end, without a person, from 0 to 100. */
  aiHandledPercent: number;
  /** The AI call rate in rupees a minute: the estimate from the environment, or what the visitor enters. */
  aiPricePerMinute: number | null;
  /** The plan's monthly fee, in rupees, excluding GST. */
  planFeePerMonth: number;
}

export interface RoiEstimate {
  aiHandledCalls: number;
  staffHoursSaved: number;
  staffCostSaved: number;
  aiMinutes: number;
  aiCallCost: number;
  planFee: number;
  monthlySaving: number;
  /** Saving as a multiple of what the AI and plan cost; null when they cost nothing. */
  returnMultiple: number | null;
  /** Calls a month at which the saving covers the plan fee; null when an AI call costs at least the staff time it frees. */
  breakEvenCalls: number | null;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

/**
 * A month's estimate: the calls the AI handles save a person's time at their hourly cost; against that, those calls' AI minutes at
 * the quoted rate and the plan fee. Every figure excludes GST. Null without an AI rate, so nothing is shown on a price we didn't give.
 */
export function roiEstimate(inputs: RoiInputs): RoiEstimate | null {
  if (
    inputs.aiPricePerMinute === null ||
    !Number.isFinite(inputs.aiPricePerMinute) ||
    inputs.aiPricePerMinute < 0
  )
    return null;
  const calls = clamp(Math.round(inputs.callsPerMonth), 0, 1_000_000);
  const share = clamp(inputs.aiHandledPercent, 0, 100) / 100;
  const aiHandledCalls = Math.round(calls * share);
  const staffHoursSaved = (aiHandledCalls * clamp(inputs.staffMinutesPerCall, 0, 120)) / 60;
  const staffCostSaved = staffHoursSaved * clamp(inputs.staffCostPerHour, 0, 100_000);
  // Every call the AI takes uses AI minutes, including the ones it hands to a person.
  const aiMinutes = calls * clamp(inputs.averageCallMinutes, 0, 60);
  const aiCallCost = aiMinutes * inputs.aiPricePerMinute;
  const planFee = clamp(inputs.planFeePerMonth, 0, 10_000_000);
  const cost = aiCallCost + planFee;
  const monthlySaving = staffCostSaved - cost;
  // What one more call saves: the staff time it frees less its AI minutes.
  const savingPerCall =
    (share *
      clamp(inputs.staffMinutesPerCall, 0, 120) *
      clamp(inputs.staffCostPerHour, 0, 100_000)) /
      60 -
    clamp(inputs.averageCallMinutes, 0, 60) * inputs.aiPricePerMinute;
  return {
    aiHandledCalls,
    staffHoursSaved: Math.round(staffHoursSaved * 10) / 10,
    staffCostSaved: Math.round(staffCostSaved),
    aiMinutes: Math.round(aiMinutes),
    aiCallCost: Math.round(aiCallCost),
    planFee: Math.round(planFee),
    monthlySaving: Math.round(monthlySaving),
    returnMultiple: cost > 0 ? Math.round((staffCostSaved / cost) * 10) / 10 : null,
    // Rounded first, so a floating-point remainder does not add a call.
    breakEvenCalls:
      savingPerCall > 0 ? Math.ceil(Number((planFee / savingPerCall).toFixed(6))) : null,
  };
}

/**
 * What a visitor's WhatsApp opens with when they send their estimate to the sales team. In English, which the team reads,
 * whatever language the page is shown in. The visitor sees it and decides whether to send it.
 */
export function roiMessage(inputs: RoiInputs, estimate: RoiEstimate, plan: string): string {
  const rupees = (value: number) => inr(Math.abs(value), { paise: false });
  return [
    'Hi, I tried the MNI Assist ROI calculator.',
    `Calls a month: ${count(inputs.callsPerMonth)}, ${inputs.averageCallMinutes} minutes each`,
    `Plan: ${plan}`,
    `Staff time freed: ${estimate.staffHoursSaved} hours a month`,
    `${estimate.monthlySaving < 0 ? 'Net cost' : 'Net saving'}: ${rupees(estimate.monthlySaving)} a month, excluding GST`,
    'I’d like to know more.',
  ].join('\n');
}
