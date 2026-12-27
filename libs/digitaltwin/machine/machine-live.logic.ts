import { TagState } from '@autoreach/api/telemetry/tag-state.enum';
import type {
  TelemetryDeviceDto,
  TelemetryPointDto,
  TelemetryTagDto,
  UpdateTelemetryTagInput,
} from '@autoreach/api/telemetry/models';
import type { ChipTone } from '@autoreach/ui/chip';

// ---- devices ---------------------------------------------------------------------------------------------------------------

export interface DeviceView {
  id: string;
  name: string;
  active: boolean;
  lastSeenAtUtc: string | null;
  agentVersion: string | null;
}

export function toDevice(d: TelemetryDeviceDto): DeviceView {
  return {
    id: d.id ?? '',
    name: d.name ?? 'Device',
    active: d.isActive ?? false,
    lastSeenAtUtc: d.lastSeenAtUtc ?? null,
    agentVersion: d.agentVersion ?? null,
  };
}

/** An agent that reports every few seconds is quiet after ten minutes without a request. */
export const QUIET_AFTER_MINUTES = 10;

export interface DeviceStatus {
  label: string;
  tone: ChipTone;
}

export function deviceStatus(d: DeviceView, now: Date = new Date()): DeviceStatus {
  if (!d.active) return { label: 'Revoked', tone: 'neutral' };
  if (!d.lastSeenAtUtc) return { label: 'Waiting for the agent', tone: 'warn' };
  const minutes = (now.getTime() - new Date(d.lastSeenAtUtc).getTime()) / 60_000;
  return minutes <= QUIET_AFTER_MINUTES
    ? { label: 'Reporting', tone: 'good' }
    : { label: 'Quiet', tone: 'bad' };
}

/** Where the agent sends batches, and what it needs: shown once beside the new token. */
export function agentSettings(apiBase: string, token: string): string {
  const base = apiBase.replace(/\/+$/, '');
  return [`AUTOREACH_ENDPOINT=${base}/api/telemetry/batch`, `AUTOREACH_DEVICE_TOKEN=${token}`].join(
    '\n',
  );
}

// ---- tags ------------------------------------------------------------------------------------------------------------------

export interface TagView {
  id: string;
  key: string;
  label: string | null;
  unit: string | null;
  componentId: string | null;
  isRunHours: boolean;
  warnLow: number | null;
  warnHigh: number | null;
  criticalLow: number | null;
  criticalHigh: number | null;
  opensTicket: boolean;
  state: TagState;
  lastValue: number | null;
  lastAtUtc: string | null;
}

export function toTag(t: TelemetryTagDto): TagView {
  return {
    id: t.id ?? '',
    key: t.key ?? '',
    label: t.label ?? null,
    unit: t.unit ?? null,
    componentId: t.componentId ?? null,
    isRunHours: t.isRunHours ?? false,
    warnLow: t.warnLow ?? null,
    warnHigh: t.warnHigh ?? null,
    criticalLow: t.criticalLow ?? null,
    criticalHigh: t.criticalHigh ?? null,
    opensTicket: t.opensTicketOnCritical ?? false,
    state: t.state ?? TagState.Unknown,
    lastValue: t.lastValue ?? null,
    lastAtUtc: t.lastAtUtc ?? null,
  };
}

export function tagName(t: Pick<TagView, 'label' | 'key'>): string {
  return t.label?.trim() ? t.label : t.key;
}

/** A tag nobody has labelled yet: the agent made it, a person still has to say what it is. */
export function needsMapping(t: Pick<TagView, 'label'>): boolean {
  return !t.label?.trim();
}

export function stateLabel(state: TagState): string {
  switch (state) {
    case TagState.Normal:
      return 'Normal';
    case TagState.Warn:
      return 'Warning';
    case TagState.Critical:
      return 'Critical';
    default:
      return 'No limits set';
  }
}

export function stateTone(state: TagState): ChipTone {
  switch (state) {
    case TagState.Normal:
      return 'good';
    case TagState.Warn:
      return 'warn';
    case TagState.Critical:
      return 'bad';
    default:
      return 'neutral';
  }
}

/** Critical first, then warning, then the rest by name: what needs a look is at the top. */
export function sortTags(tags: readonly TagView[]): TagView[] {
  const rank = (s: TagState) => (s === TagState.Critical ? 0 : s === TagState.Warn ? 1 : 2);
  return [...tags].sort(
    (a, b) =>
      rank(a.state) - rank(b.state) ||
      Number(needsMapping(b)) - Number(needsMapping(a)) ||
      tagName(a).localeCompare(tagName(b), undefined, { numeric: true }),
  );
}

/** "1,412 rpm": a value with its unit, trimmed to something readable. */
export function formatValue(value: number | null, unit: string | null): string {
  if (value === null) return '—';
  const shown =
    Math.abs(value) >= 1000
      ? Math.round(value).toLocaleString('en-IN')
      : String(Math.round(value * 100) / 100);
  return unit ? `${shown} ${unit}` : shown;
}

/** How long ago a reading was, in a few words. */
export function ago(iso: string | null, now: Date = new Date()): string {
  if (!iso) return 'never';
  const seconds = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  if (seconds < 90) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 90) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 36 ? `${hours} h ago` : `${Math.round(hours / 24)} days ago`;
}

// ---- the edit form ---------------------------------------------------------------------------------------------------------

/** The form's numbers are text while a person types; an empty box is no limit. */
export interface TagForm {
  label: string;
  unit: string;
  componentId: string;
  isRunHours: boolean;
  warnLow: string;
  warnHigh: string;
  criticalLow: string;
  criticalHigh: string;
  opensTicket: boolean;
}

export function toForm(t: TagView): TagForm {
  const n = (v: number | null) => (v === null ? '' : String(v));
  return {
    label: t.label ?? '',
    unit: t.unit ?? '',
    componentId: t.componentId ?? '',
    isRunHours: t.isRunHours,
    warnLow: n(t.warnLow),
    warnHigh: n(t.warnHigh),
    criticalLow: n(t.criticalLow),
    criticalHigh: n(t.criticalHigh),
    opensTicket: t.opensTicket,
  };
}

/** An empty box is no limit (null); text that is not a number is NaN, which the form refuses. */
export function parseLimit(text: string): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  return Number(trimmed.replace(/,/g, ''));
}

/** Why the limits cannot be saved, or null. Mirrors the API: low below high, warn inside critical, all real numbers. */
export function formProblem(f: TagForm): string | null {
  const wl = parseLimit(f.warnLow);
  const wh = parseLimit(f.warnHigh);
  const cl = parseLimit(f.criticalLow);
  const ch = parseLimit(f.criticalHigh);
  if ([wl, wh, cl, ch].some((v) => v !== null && !Number.isFinite(v)))
    return 'A limit must be a number.';
  if (wl !== null && wh !== null && wl >= wh)
    return 'The warning low line must be below the warning high line.';
  if (cl !== null && ch !== null && cl >= ch)
    return 'The critical low line must be below the critical high line.';
  if (wh !== null && ch !== null && wh > ch)
    return 'The warning high line must not be above the critical high line.';
  if (wl !== null && cl !== null && wl < cl)
    return 'The warning low line must not be below the critical low line.';
  if (f.opensTicket && ch === null && cl === null)
    return 'Set a critical line before asking for a ticket.';
  return null;
}

export function toUpdate(f: TagForm): UpdateTelemetryTagInput {
  return {
    label: f.label.trim() || null,
    unit: f.unit.trim() || null,
    componentId: f.componentId || null,
    isRunHours: f.isRunHours,
    warnLow: parseLimit(f.warnLow),
    warnHigh: parseLimit(f.warnHigh),
    criticalLow: parseLimit(f.criticalLow),
    criticalHigh: parseLimit(f.criticalHigh),
    opensTicketOnCritical: f.opensTicket,
  };
}

// ---- the chart -------------------------------------------------------------------------------------------------------------

export interface Point {
  at: number;
  min: number;
  max: number;
  avg: number;
}

export function toPoints(rows: readonly TelemetryPointDto[]): Point[] {
  return rows
    .filter((r) => r.hourUtc)
    .map((r) => ({
      at: new Date(r.hourUtc!).getTime(),
      min: r.min ?? 0,
      max: r.max ?? 0,
      avg: r.average ?? 0,
    }))
    .sort((a, b) => a.at - b.at);
}

export interface Chart {
  /** The average line. */
  line: string;
  /** The band between each hour's smallest and largest reading. */
  band: string;
  yMin: number;
  yMax: number;
  /** Horizontal threshold lines that fall inside the plotted range, as y positions. */
  lines: { y: number; tone: 'warn' | 'bad' }[];
  empty: boolean;
}

/**
 * The chart as two SVG paths: the hourly average as a line and the min to max range as a band behind it, scaled to fit. The threshold
 * lines that fall inside the range are drawn too. Gaps are bridged: an hour with no readings is simply not a point.
 */
export function buildChart(
  points: readonly Point[],
  width: number,
  height: number,
  limits: { warn: (number | null)[]; critical: (number | null)[] } = { warn: [], critical: [] },
): Chart {
  if (points.length === 0) return { line: '', band: '', yMin: 0, yMax: 0, lines: [], empty: true };

  const lows = points.map((p) => p.min);
  const highs = points.map((p) => p.max);
  const rawMin = Math.min(...lows);
  const rawMax = Math.max(...highs);
  // A flat series would divide by zero: give it a little room either side.
  const pad = rawMax === rawMin ? Math.max(1, Math.abs(rawMax) * 0.05) : (rawMax - rawMin) * 0.08;
  const yMin = rawMin - pad;
  const yMax = rawMax + pad;

  const t0 = points[0].at;
  const t1 = points[points.length - 1].at;
  const x = (at: number) => (t1 === t0 ? width / 2 : ((at - t0) / (t1 - t0)) * width);
  const y = (v: number) => height - ((v - yMin) / (yMax - yMin)) * height;
  const f = (n: number) => n.toFixed(1);

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${f(x(p.at))},${f(y(p.avg))}`).join(' ');
  const top = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${f(x(p.at))},${f(y(p.max))}`).join(' ');
  const bottom = [...points]
    .reverse()
    .map((p) => `L${f(x(p.at))},${f(y(p.min))}`)
    .join(' ');

  const inside = (v: number | null): v is number => v !== null && v > yMin && v < yMax;
  const lines = [
    ...limits.warn.filter(inside).map((v) => ({ y: y(v), tone: 'warn' as const })),
    ...limits.critical.filter(inside).map((v) => ({ y: y(v), tone: 'bad' as const })),
  ];

  return { line, band: `${top} ${bottom} Z`, yMin, yMax, lines, empty: false };
}

export const RANGES = [
  { id: '24h', label: '24 hours', hours: 24 },
  { id: '7d', label: '7 days', hours: 24 * 7 },
  { id: '30d', label: '30 days', hours: 24 * 30 },
] as const;

export type RangeId = (typeof RANGES)[number]['id'];

export function rangeHours(id: RangeId): number {
  return RANGES.find((r) => r.id === id)?.hours ?? 24 * 7;
}
