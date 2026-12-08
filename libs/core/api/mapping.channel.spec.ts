import { describe, expect, it } from 'vitest';

import { ChannelDto, CoexistenceSyncState } from '@autoreach/api/channels';
import { toChannel } from './mapping';

const dto = (extra: Partial<ChannelDto> = {}): ChannelDto =>
  ({
    id: 'c1',
    displayPhoneNumber: '+91 98765 43210',
    verifiedName: 'Vertex',
    throughputMps: 20,
    ...extra,
  }) as ChannelDto;

describe('toChannel coexistence', () => {
  it('has no coexistence status for an ordinary number', () => {
    expect(toChannel(dto()).coexistence).toBeUndefined();
  });

  it.each([
    [CoexistenceSyncState.Pending, 'pending'],
    [CoexistenceSyncState.Syncing, 'syncing'],
    [CoexistenceSyncState.Complete, 'complete'],
    [CoexistenceSyncState.Failed, 'failed'],
  ])('reads sync state %s as %s with the server message', (state, expected) => {
    const channel = toChannel(
      dto({ isCoexistence: true, coexistenceSyncState: state, coexistenceSyncMessage: 'note' }),
    );
    expect(channel.coexistence).toEqual({ sync: expected, message: 'note' });
  });

  it('keeps the 20 per second throughput Meta allows a coexistence number', () => {
    expect(toChannel(dto({ isCoexistence: true })).throughput).toBe(20);
  });
});
