import { describe, expect, it } from 'vitest';

import { ChannelKind } from '@autoreach/api/channels/channel-kind.enum';
import { switchOfChannel } from './channel-switch';

describe('switchOfChannel', () => {
  it('names the host switch each channel runs on', () => {
    expect(switchOfChannel(ChannelKind.WhatsApp)).toBe('WhatsApp');
    expect(switchOfChannel(ChannelKind.Instagram)).toBe('Instagram');
    expect(switchOfChannel(ChannelKind.Messenger)).toBe('Messenger');
    expect(switchOfChannel(ChannelKind.Sms)).toBe('Sms');
    expect(switchOfChannel(ChannelKind.Email)).toBe('Email');
    expect(switchOfChannel(ChannelKind.Voice)).toBe('Voice');
  });

  it('covers every channel kind', () => {
    const kinds = Object.values(ChannelKind).filter((v): v is ChannelKind => typeof v === 'number');
    for (const kind of kinds) expect(switchOfChannel(kind)).toBeTruthy();
  });
});
