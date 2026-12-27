import { AssetActionKind } from '@autoreach/api/pipeline/asset-action-kind.enum';
import { AssetHealthBand } from '@autoreach/api/pipeline/asset-health-band.enum';
import { AssetHealthSignal } from '@autoreach/api/pipeline/asset-health-signal.enum';
import type { AssetHealthSettingsDto, AssetTwinOverviewDto } from '@autoreach/api/pipeline/models';
import type { ChipTone } from '@autoreach/ui/chip';

export interface OverviewDeduction {
  signal: AssetHealthSignal;
  points: number;
}

export interface OverviewAction {
  kind: AssetActionKind;
  priority: number;
  relatedId: string | null;
}

export interface OverviewDates {
  warrantyEndsOn: string | null;
  amcEndsOn: string | null;
  calibrationDueOn: string | null;
  lastServicedOn: string | null;
  nextPmOn: string | null;
}

/** The overview with every field present (the generated DTO marks them all optional). */
export interface OverviewView {
  score: number | null;
  band: AssetHealthBand | null;
  computedAtUtc: string;
  deductions: OverviewDeduction[];
  actions: OverviewAction[];
  dates: OverviewDates;
  runHours: number | null;
  hoursToService: number | null;
}

export function toOverview(d: AssetTwinOverviewDto): OverviewView {
  return {
    score: d.score ?? null,
    band: d.band ?? null,
    computedAtUtc: d.computedAtUtc ?? '',
    deductions: (d.deductions ?? []).map((x) => ({
      signal: x.signal ?? AssetHealthSignal.ComponentsUnchecked,
      points: x.points ?? 0,
    })),
    actions: (d.nextActions ?? []).map((a) => ({
      kind: a.kind ?? AssetActionKind.CheckComponents,
      priority: a.priority ?? 0,
      relatedId: a.relatedId ?? null,
    })),
    dates: {
      warrantyEndsOn: d.dates?.warrantyEndsOn ?? null,
      amcEndsOn: d.dates?.amcEndsOn ?? null,
      calibrationDueOn: d.dates?.calibrationDueOn ?? null,
      lastServicedOn: d.dates?.lastServicedOn ?? null,
      nextPmOn: d.dates?.nextPmOn ?? null,
    },
    runHours: d.runHours ?? null,
    hoursToService: d.hoursToService ?? null,
  };
}

// ---- band ------------------------------------------------------------------------------------------------------------------

export function bandLabel(band: AssetHealthBand | null): string {
  switch (band) {
    case AssetHealthBand.Good:
      return 'Good';
    case AssetHealthBand.Watch:
      return 'Watch';
    case AssetHealthBand.AtRisk:
      return 'At risk';
    default:
      return 'Not scored';
  }
}

export function bandTone(band: AssetHealthBand | null): ChipTone {
  switch (band) {
    case AssetHealthBand.Good:
      return 'good';
    case AssetHealthBand.Watch:
      return 'warn';
    case AssetHealthBand.AtRisk:
      return 'bad';
    default:
      return 'neutral';
  }
}

/** The stroke colour of the dial, from the same status tokens the chips use. */
export function bandColor(band: AssetHealthBand | null): string {
  switch (band) {
    case AssetHealthBand.Good:
      return 'var(--ar-green-600)';
    case AssetHealthBand.Watch:
      return 'var(--ar-warn-600)';
    case AssetHealthBand.AtRisk:
      return 'var(--ar-bad-600)';
    default:
      return 'var(--ar-line-300)';
  }
}

/** Circle size of the dial: the stroke dash that draws `score` percent of the circle. */
export const DIAL_RADIUS = 52;
export const DIAL_LENGTH = 2 * Math.PI * DIAL_RADIUS;

export function dialDash(score: number | null): string {
  const filled = (Math.min(Math.max(score ?? 0, 0), 100) / 100) * DIAL_LENGTH;
  return `${filled.toFixed(2)} ${(DIAL_LENGTH - filled).toFixed(2)}`;
}

// ---- deductions ------------------------------------------------------------------------------------------------------------

const SIGNAL_TEXT: Record<AssetHealthSignal, string> = {
  [AssetHealthSignal.EndOfLifeParts]: 'Parts that are discontinued or out of support',
  [AssetHealthSignal.OpenBreakdown]: 'A breakdown is open',
  [AssetHealthSignal.RecentBreakdowns]: 'Breakdowns in the last 90 days',
  [AssetHealthSignal.PmOverdue]: 'Preventive maintenance is overdue',
  [AssetHealthSignal.CalibrationOverdue]: 'Calibration is overdue',
  [AssetHealthSignal.NoCover]: 'No warranty and no AMC',
  [AssetHealthSignal.ComponentsUnchecked]: 'Parts list not checked in a year',
  [AssetHealthSignal.ActiveAlarm]: 'A live reading is past its critical line',
};

export function signalText(signal: AssetHealthSignal): string {
  return SIGNAL_TEXT[signal] ?? 'Other';
}

/** The three biggest deductions, biggest first. */
export function topDeductions(items: readonly OverviewDeduction[], n = 3): OverviewDeduction[] {
  return [...items].sort((a, b) => b.points - a.points).slice(0, n);
}

// ---- next actions ----------------------------------------------------------------------------------------------------------

const ACTION_TEXT: Record<AssetActionKind, { label: string; hint: string }> = {
  [AssetActionKind.ResolveBreakdown]: {
    label: 'Open the breakdown ticket',
    hint: 'A breakdown is open on this machine.',
  },
  [AssetActionKind.MigrateParts]: {
    label: 'Plan a part migration',
    hint: 'Parts are phased out or no longer supported.',
  },
  [AssetActionKind.RenewAmc]: {
    label: 'Renew the AMC',
    hint: 'The contract ends soon or has ended.',
  },
  [AssetActionKind.ServiceDue]: {
    label: 'Book a service visit',
    hint: 'Preventive maintenance is overdue.',
  },
  [AssetActionKind.CalibrationDue]: {
    label: 'Book a calibration',
    hint: 'Calibration is overdue.',
  },
  [AssetActionKind.AddCover]: {
    label: 'Offer an AMC',
    hint: 'The machine has no warranty and no AMC.',
  },
  [AssetActionKind.CheckComponents]: {
    label: 'Check the parts list',
    hint: 'Not checked against the machine in a year.',
  },
  [AssetActionKind.InvestigateAlarm]: {
    label: 'Look at the live readings',
    hint: 'A reading is past its critical line right now.',
  },
};

export function actionLabel(kind: AssetActionKind): string {
  return ACTION_TEXT[kind]?.label ?? 'Next step';
}

export function actionHint(kind: AssetActionKind): string {
  return ACTION_TEXT[kind]?.hint ?? '';
}

/** Where an action goes: a page that already exists, or back to this machine's Parts tab. */
export type ActionTarget =
  | { type: 'link'; url: string; query?: Record<string, string> }
  | { type: 'parts' }
  | { type: 'live' };

export function actionTarget(action: OverviewAction, contactId: string | null): ActionTarget {
  switch (action.kind) {
    case AssetActionKind.ResolveBreakdown:
      return action.relatedId
        ? { type: 'link', url: `/helpdesk/${action.relatedId}` }
        : { type: 'link', url: '/helpdesk' };
    case AssetActionKind.MigrateParts:
      return contactId
        ? { type: 'link', url: '/obsolescence', query: { contactId } }
        : { type: 'link', url: '/obsolescence' };
    case AssetActionKind.RenewAmc:
      return { type: 'link', url: '/renewals' };
    case AssetActionKind.ServiceDue:
    case AssetActionKind.CalibrationDue:
      return { type: 'link', url: '/helpdesk/new' };
    case AssetActionKind.AddCover:
      return { type: 'link', url: '/quotations/new' };
    case AssetActionKind.InvestigateAlarm:
      return { type: 'live' };
    case AssetActionKind.CheckComponents:
    default:
      return { type: 'parts' };
  }
}

// ---- key dates -------------------------------------------------------------------------------------------------------------

export type DateStatus = 'none' | 'ok' | 'soon' | 'overdue';

/** A date that has passed is overdue, one within 60 days is soon. `none` when the date is not set. */
export function dateStatus(iso: string | null, now: Date = new Date()): DateStatus {
  if (!iso) return 'none';
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return 'none';
  const days = (at.getTime() - now.getTime()) / 86_400_000;
  return days < 0 ? 'overdue' : days <= 60 ? 'soon' : 'ok';
}

export function dateTone(status: DateStatus): ChipTone {
  return status === 'overdue'
    ? 'bad'
    : status === 'soon'
      ? 'warn'
      : status === 'ok'
        ? 'good'
        : 'neutral';
}

// ---- weights form ----------------------------------------------------------------------------------------------------------

export interface WeightField {
  key: keyof AssetHealthSettingsDto;
  label: string;
  hint: string;
  min: number;
  max: number;
}

export const WEIGHT_FIELDS: readonly WeightField[] = [
  {
    key: 'discontinued',
    label: 'Discontinued part',
    hint: 'Points off for each, up to the parts cap.',
    min: 0,
    max: 100,
  },
  {
    key: 'endOfSupport',
    label: 'Part out of support',
    hint: 'Points off for each, up to the parts cap.',
    min: 0,
    max: 100,
  },
  {
    key: 'partsCap',
    label: 'Parts cap',
    hint: 'The most the parts can take off together.',
    min: 0,
    max: 100,
  },
  {
    key: 'openBreakdown',
    label: 'Open breakdown',
    hint: 'While a breakdown ticket is open.',
    min: 0,
    max: 100,
  },
  {
    key: 'breakdown',
    label: 'Breakdown in 90 days',
    hint: 'Points off for each, up to the cap below.',
    min: 0,
    max: 100,
  },
  {
    key: 'breakdownCap',
    label: 'Breakdowns cap',
    hint: 'The most recent breakdowns can take off.',
    min: 0,
    max: 100,
  },
  {
    key: 'pmOverdue',
    label: 'PM overdue',
    hint: 'Last service plus the PM interval has passed.',
    min: 0,
    max: 100,
  },
  {
    key: 'calibrationOverdue',
    label: 'Calibration overdue',
    hint: 'The calibration date has passed.',
    min: 0,
    max: 100,
  },
  { key: 'noCover', label: 'No warranty or AMC', hint: 'Neither is running.', min: 0, max: 100 },
  {
    key: 'componentsUnchecked',
    label: 'Parts not checked',
    hint: 'Not checked against the machine in a year.',
    min: 0,
    max: 100,
  },
  {
    key: 'activeAlarm',
    label: 'Live alarm',
    hint: 'While any live reading is past its critical line.',
    min: 0,
    max: 100,
  },
  {
    key: 'goodFrom',
    label: 'Good from',
    hint: 'A score at or above this is Good.',
    min: 1,
    max: 100,
  },
  {
    key: 'watchFrom',
    label: 'Watch from',
    hint: 'At or above this is Watch, below it At risk.',
    min: 1,
    max: 100,
  },
];

/** Why a set of weights cannot be saved, or null. Mirrors the API's check so the form can say so before sending. */
export function weightsProblem(w: AssetHealthSettingsDto): string | null {
  for (const f of WEIGHT_FIELDS) {
    const v = w[f.key] as number | undefined;
    if (v === undefined || !Number.isFinite(v) || v < f.min || v > f.max) {
      return `${f.label} must be between ${f.min} and ${f.max}.`;
    }
  }
  return (w.goodFrom ?? 0) <= (w.watchFrom ?? 0) ? 'Good must start above Watch.' : null;
}
