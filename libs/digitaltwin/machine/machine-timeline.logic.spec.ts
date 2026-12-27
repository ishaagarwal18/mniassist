import { describe, expect, it } from 'vitest';

import { AssetEventKind } from '@autoreach/api/pipeline/asset-event-kind.enum';
import {
  groupByDay,
  groupOf,
  groupsWithEvents,
  inGroup,
  kindLabel,
  occurredAtFor,
  toTimelineEvent,
  TYPED_KINDS,
} from './machine-timeline.logic';

const ev = (id: string, kind: AssetEventKind, at: string) =>
  toTimelineEvent({ id, kind, occurredAtUtc: at, summary: id });

describe('machine-timeline.logic', () => {
  it('reads an API event with defaults for missing fields and marks typed ones', () => {
    expect(toTimelineEvent({})).toMatchObject({
      id: '',
      summary: '',
      userName: null,
      kind: AssetEventKind.Note,
      typed: true,
    });
    expect(toTimelineEvent({ kind: AssetEventKind.TicketOpened, userName: 'Asha' })).toMatchObject({
      typed: false,
      userName: 'Asha',
    });
  });

  it('sorts every kind into a filter group and gives it a label', () => {
    expect(groupOf(AssetEventKind.VisitCompleted)).toBe('service');
    expect(groupOf(AssetEventKind.ComponentChanged)).toBe('parts');
    expect(groupOf(AssetEventKind.AmcRenewed)).toBe('contract');
    expect(groupOf(AssetEventKind.QrScanned)).toBe('scans');
    expect(groupOf(AssetEventKind.FirmwareUpdated)).toBe('field');
    expect(groupOf(AssetEventKind.DocumentAdded)).toBe('documents');
    expect(kindLabel(AssetEventKind.TicketClosed)).toBe('Ticket resolved');
  });

  it('only a person can type the four field kinds', () => {
    expect([...TYPED_KINDS]).toEqual([
      AssetEventKind.PartSwapped,
      AssetEventKind.FirmwareUpdated,
      AssetEventKind.SettingsChanged,
      AssetEventKind.Note,
    ]);
  });

  it('offers only the filters that have events', () => {
    const events = [
      ev('a', AssetEventKind.TicketOpened, '2026-12-09T10:00:00Z'),
      ev('b', AssetEventKind.AmcRenewed, '2026-12-08T10:00:00Z'),
    ];
    expect(groupsWithEvents(events).map((g) => g.id)).toEqual(['all', 'service', 'contract']);
    expect(events.filter((e) => inGroup(e, 'service')).map((e) => e.id)).toEqual(['a']);
    expect(events.filter((e) => inGroup(e, 'all'))).toHaveLength(2);
  });

  it('buckets newest first by local day', () => {
    const buckets = groupByDay([
      ev('old', AssetEventKind.Note, '2026-12-01T12:00:00'),
      ev('new1', AssetEventKind.Note, '2026-12-09T12:00:00'),
      ev('new2', AssetEventKind.Note, '2026-12-09T09:00:00'),
    ]);
    expect(buckets.map((b) => b.events.map((e) => e.id))).toEqual([['new1', 'new2'], ['old']]);
  });

  it('sends nothing for today and noon local for an earlier day', () => {
    const now = new Date(2026, 11, 9, 15, 30);
    expect(occurredAtFor('', now)).toBeNull();
    expect(occurredAtFor('2026-12-09', now)).toBeNull();
    expect(occurredAtFor('2026-12-12', now)).toBeNull();
    const earlier = occurredAtFor('2026-12-05', now);
    expect(earlier).not.toBeNull();
    expect(new Date(earlier as string).getHours()).toBe(12);
    expect(new Date(earlier as string).getDate()).toBe(5);
  });
});
