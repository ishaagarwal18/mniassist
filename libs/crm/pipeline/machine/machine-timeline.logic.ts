import { AssetEventKind } from '@autoreach/api/pipeline/asset-event-kind.enum';
import type { AssetEventDto } from '@autoreach/api/pipeline/models';

/** One line of the timeline with every field present (the generated DTO marks them all optional). */
export interface TimelineEvent {
  id: string;
  kind: AssetEventKind;
  atUtc: string;
  summary: string;
  userName: string | null;
  /** A person typed this one in the field (not written by a module). */
  typed: boolean;
}

export type TimelineGroup =
  'all' | 'service' | 'parts' | 'contract' | 'field' | 'documents' | 'scans' | 'telemetry';

export interface GroupOption {
  id: TimelineGroup;
  label: string;
}

export const GROUPS: readonly GroupOption[] = [
  { id: 'all', label: 'Everything' },
  { id: 'service', label: 'Tickets and visits' },
  { id: 'parts', label: 'Parts' },
  { id: 'contract', label: 'AMC' },
  { id: 'field', label: 'Field changes' },
  { id: 'documents', label: 'Documents' },
  { id: 'scans', label: 'Sticker scans' },
];

const GROUP_OF: Record<AssetEventKind, TimelineGroup> = {
  [AssetEventKind.TicketOpened]: 'service',
  [AssetEventKind.TicketClosed]: 'service',
  [AssetEventKind.VisitCompleted]: 'service',
  [AssetEventKind.ComponentAdded]: 'parts',
  [AssetEventKind.ComponentRemoved]: 'parts',
  [AssetEventKind.ComponentChanged]: 'parts',
  [AssetEventKind.AmcRenewed]: 'contract',
  [AssetEventKind.QrScanned]: 'scans',
  [AssetEventKind.DocumentAdded]: 'documents',
  [AssetEventKind.PartSwapped]: 'field',
  [AssetEventKind.FirmwareUpdated]: 'field',
  [AssetEventKind.SettingsChanged]: 'field',
  [AssetEventKind.Note]: 'field',
  [AssetEventKind.Alarm]: 'telemetry',
  [AssetEventKind.ThresholdCrossed]: 'telemetry',
  [AssetEventKind.ConnectorOffline]: 'telemetry',
};

const LABEL: Record<AssetEventKind, string> = {
  [AssetEventKind.TicketOpened]: 'Ticket opened',
  [AssetEventKind.TicketClosed]: 'Ticket resolved',
  [AssetEventKind.VisitCompleted]: 'Visit completed',
  [AssetEventKind.ComponentAdded]: 'Part added',
  [AssetEventKind.ComponentRemoved]: 'Part removed',
  [AssetEventKind.ComponentChanged]: 'Part changed',
  [AssetEventKind.AmcRenewed]: 'AMC renewed',
  [AssetEventKind.QrScanned]: 'Sticker scanned',
  [AssetEventKind.DocumentAdded]: 'Document',
  [AssetEventKind.PartSwapped]: 'Part swapped',
  [AssetEventKind.FirmwareUpdated]: 'Firmware updated',
  [AssetEventKind.SettingsChanged]: 'Settings changed',
  [AssetEventKind.Note]: 'Note',
  [AssetEventKind.Alarm]: 'Alarm',
  [AssetEventKind.ThresholdCrossed]: 'Threshold crossed',
  [AssetEventKind.ConnectorOffline]: 'Connector offline',
};

/** What a person can log from the field, in the order the form lists them. */
export const TYPED_KINDS: readonly AssetEventKind[] = [
  AssetEventKind.PartSwapped,
  AssetEventKind.FirmwareUpdated,
  AssetEventKind.SettingsChanged,
  AssetEventKind.Note,
];

export function kindLabel(kind: AssetEventKind): string {
  return LABEL[kind] ?? 'Event';
}

export function groupOf(kind: AssetEventKind): TimelineGroup {
  return GROUP_OF[kind] ?? 'all';
}

export function toTimelineEvent(e: AssetEventDto): TimelineEvent {
  const kind = e.kind ?? AssetEventKind.Note;
  return {
    id: e.id ?? '',
    kind,
    atUtc: e.occurredAtUtc ?? '',
    summary: e.summary ?? '',
    userName: e.userName ?? null,
    typed: TYPED_KINDS.includes(kind),
  };
}

export function inGroup(e: TimelineEvent, group: TimelineGroup): boolean {
  return group === 'all' || groupOf(e.kind) === group;
}

/** The events of a group, plus the groups that actually have events (so empty filters are not offered). */
export function groupsWithEvents(events: readonly TimelineEvent[]): GroupOption[] {
  return GROUPS.filter((g) => g.id === 'all' || events.some((e) => groupOf(e.kind) === g.id));
}

export interface DayBucket {
  /** Local calendar day, "2026-12-09". */
  day: string;
  events: TimelineEvent[];
}

function localDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Events newest first, in one bucket per local day. */
export function groupByDay(events: readonly TimelineEvent[]): DayBucket[] {
  const sorted = [...events].sort((a, b) => b.atUtc.localeCompare(a.atUtc));
  const buckets: DayBucket[] = [];
  for (const e of sorted) {
    const day = localDay(e.atUtc);
    const last = buckets[buckets.length - 1];
    if (last && last.day === day) last.events.push(e);
    else buckets.push({ day, events: [e] });
  }
  return buckets;
}

/**
 * What to send as "when it happened". Today (or nothing) means now, so the server stamps the exact time; an earlier day is
 * noon of that day in the person's own time zone.
 */
export function occurredAtFor(dateInput: string, now: Date = new Date()): string | null {
  if (!dateInput) return null;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (dateInput >= today) return null;
  const at = new Date(`${dateInput}T12:00:00`);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}
