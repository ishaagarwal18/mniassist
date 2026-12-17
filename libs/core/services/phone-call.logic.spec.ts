import { describe, expect, it } from 'vitest';

import { VoiceCallStatus } from '@autoreach/api/voice';
import { clockText, isPhoneCallOver, phoneCallPhase, phoneCallText } from './phone-call.logic';

describe('phoneCallPhase', () => {
  it('names each stage of a click-to-call', () => {
    expect(phoneCallPhase(VoiceCallStatus.Queued)).toBe('placing');
    expect(phoneCallPhase(VoiceCallStatus.Ringing)).toBe('ringing-you');
    expect(phoneCallPhase(VoiceCallStatus.InProgress)).toBe('on-call');
    expect(phoneCallPhase(VoiceCallStatus.Completed)).toBe('ended');
    expect(phoneCallPhase(VoiceCallStatus.Busy)).toBe('not-answered');
    expect(phoneCallPhase(VoiceCallStatus.NoAnswer)).toBe('not-answered');
    expect(phoneCallPhase(VoiceCallStatus.Failed)).toBe('failed');
    expect(phoneCallPhase(VoiceCallStatus.Canceled)).toBe('failed');
  });

  it('is over once the call has ended one way or another, not while it is live', () => {
    expect(isPhoneCallOver('placing')).toBe(false);
    expect(isPhoneCallOver('ringing-you')).toBe(false);
    expect(isPhoneCallOver('on-call')).toBe(false);
    expect(isPhoneCallOver('ended')).toBe(true);
    expect(isPhoneCallOver('not-answered')).toBe(true);
    expect(isPhoneCallOver('failed')).toBe(true);
  });
});

describe('phoneCallText', () => {
  it('tells the rep to pick up their own phone first', () => {
    expect(phoneCallText('ringing-you', VoiceCallStatus.Ringing)).toContain(
      'Your phone is ringing',
    );
  });

  it('says busy and no answer apart', () => {
    expect(phoneCallText('not-answered', VoiceCallStatus.Busy)).toBe('The line was busy');
    expect(phoneCallText('not-answered', VoiceCallStatus.NoAnswer)).toBe('Nobody answered');
  });

  it('adds the provider message to a failure when there is one', () => {
    expect(phoneCallText('failed', VoiceCallStatus.Failed, ' number invalid ')).toBe(
      'The call failed: number invalid',
    );
    expect(phoneCallText('failed', VoiceCallStatus.Failed, null)).toBe('The call failed');
  });
});

describe('clockText', () => {
  it('formats minutes and seconds, and hours from an hour', () => {
    expect(clockText(0)).toBe('0:00');
    expect(clockText(75)).toBe('1:15');
    expect(clockText(3725)).toBe('1:02:05');
    expect(clockText(-4)).toBe('0:00');
  });
});
