import type { StatTone } from '@autoreach/ui';
import type { CostByDayDto } from '@autoreach/api/billing/cost-overview.service';

/** How worried to look about the wallet running out. */
export function runwayTone(daysLeft: number | null | undefined): StatTone {
  if (daysLeft == null) return 'neutral';
  if (daysLeft <= 3) return 'bad';
  if (daysLeft <= 7) return 'amber';
  return 'good';
}

/** "About 12 days at this pace", or why there is no figure. */
export function runwayNote(
  daysLeft: number | null | undefined,
  averageDailyInPaise: number,
): string {
  if (daysLeft == null || averageDailyInPaise <= 0) return 'Nothing spent in the last 14 days';
  if (daysLeft === 0) return 'Less than a day at this pace';
  return `About ${daysLeft} day${daysLeft === 1 ? '' : 's'} at this pace`;
}

export interface Bar {
  day: string;
  billedInPaise: number;
  messageCount: number;
  /** 0 to 100, the bar's height against the busiest day. */
  height: number;
}

/** The bars of the daily chart: every day of the period, a day with no spend as an empty bar, heights against the biggest day. */
export function dailyBars(daily: readonly CostByDayDto[], fromUtc: string, toUtc: string): Bar[] {
  const byDay = new Map(daily.map((d) => [d.day.slice(0, 10), d]));
  const IST = 330 * 60_000;
  const first = new Date(new Date(fromUtc).getTime() + IST);
  const last = new Date(new Date(toUtc).getTime() + IST);
  const days: string[] = [];
  for (
    let t = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate());
    t <= Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate()) &&
    days.length < 400;
    t += 86_400_000
  ) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  const biggest = Math.max(1, ...daily.map((d) => d.billedInPaise));
  return days.map((day) => {
    const d = byDay.get(day);
    return {
      day,
      billedInPaise: d?.billedInPaise ?? 0,
      messageCount: d?.messageCount ?? 0,
      height: d
        ? Math.max(d.billedInPaise > 0 ? 3 : 0, Math.round((100 * d.billedInPaise) / biggest))
        : 0,
    };
  });
}

/** The share of the period's spend, as a whole percent, for the tables' bars. */
export function shareOf(part: number, total: number): number {
  return total > 0 ? Math.round((100 * part) / total) : 0;
}

/** The budget in words: how much is used, what is left, and what happens next. */
export function budgetNote(spent: number, budget: number, percent: number, level: number): string {
  const rupees = (p: number) => '₹' + Math.round(p / 100).toLocaleString('en-IN');
  if (budget <= 0) return '';
  if (level === 3) {
    return `${rupees(spent)} of ${rupees(budget)} used. The budget is reached, so campaigns are paused until you raise it or the month turns.`;
  }
  const left = rupees(Math.max(0, budget - spent));
  return level === 2
    ? `${rupees(spent)} of ${rupees(budget)} used (${percent}%). ${left} left before campaigns pause.`
    : `${rupees(spent)} of ${rupees(budget)} used (${percent}%). ${left} left this month.`;
}

/** The colour of the budget bar. */
export function budgetTone(level: number): 'neutral' | 'amber' | 'bad' {
  return level === 3 ? 'bad' : level === 2 ? 'amber' : 'neutral';
}

const AI_FEATURES: Record<string, string> = {
  ChatbotResponder: 'Assistant replies to customers',
  KnowledgeService: 'Answers from your knowledge base',
  ReportNarrator: 'Report summaries',
  ModelAiCompletionProvider: 'Reply suggestions and drafts',
  RfqDocumentReader: 'Quote requests read from files',
  PhotoQuoteAppService: 'Quotes from photos',
  BusinessCardAppService: 'Visiting cards read',
  TenderAlertExtractionJob: 'Tender alerts read',
  FaultCodeExtractionJob: 'Fault codes read from manuals',
  CallAssistAppService: 'Call assist for your team',
  IvrLookupService: 'Phone menu look-ups',
  VoiceAgentBuilder: 'Voice agent builder',
  VoiceCallAnalyzer: 'Call summaries',
  WhatsAppCallAppService: 'WhatsApp call summaries',
};

/** A feature's code name in words: known ones by name, any other split at its capitals. */
export function aiFeatureLabel(feature: string): string {
  if (AI_FEATURES[feature]) return AI_FEATURES[feature];
  const words = feature.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The AI allowance in words: how much is used, and what happens at the limit. */
export function aiUseNote(calls: number, cap: number): string {
  if (cap <= 0)
    return `${calls.toLocaleString('en-IN')} uses this month. There is no limit on your plan.`;
  const left = Math.max(0, cap - calls);
  return left === 0
    ? `${calls.toLocaleString('en-IN')} of ${cap.toLocaleString('en-IN')} uses this month. The limit is reached; AI features start again next month.`
    : `${calls.toLocaleString('en-IN')} of ${cap.toLocaleString('en-IN')} uses this month. ${left.toLocaleString('en-IN')} left.`;
}
