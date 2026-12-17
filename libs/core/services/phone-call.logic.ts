import { VoiceCallStatus } from '@autoreach/api/voice';

/** Where a click-to-call is, in words a person on the phone understands. */
export type PhoneCallPhase =
  'placing' | 'ringing-you' | 'on-call' | 'ended' | 'not-answered' | 'failed';

/**
 * A click-to-call rings the rep's own phone first and dials the customer once the rep picks up, so "ringing" means the rep's phone.
 * The provider reports one "in progress" for everything after the rep answers.
 */
export function phoneCallPhase(status: VoiceCallStatus): PhoneCallPhase {
  switch (status) {
    case VoiceCallStatus.Queued:
      return 'placing';
    case VoiceCallStatus.Ringing:
      return 'ringing-you';
    case VoiceCallStatus.InProgress:
      return 'on-call';
    case VoiceCallStatus.Completed:
      return 'ended';
    case VoiceCallStatus.Busy:
    case VoiceCallStatus.NoAnswer:
      return 'not-answered';
    default:
      return 'failed';
  }
}

/** Whether the provider will report nothing more about the call. */
export const isPhoneCallOver = (phase: PhoneCallPhase): boolean =>
  phase === 'ended' || phase === 'not-answered' || phase === 'failed';

export function phoneCallText(
  phase: PhoneCallPhase,
  status: VoiceCallStatus,
  error?: string | null,
): string {
  switch (phase) {
    case 'placing':
      return 'Placing the call…';
    case 'ringing-you':
      return 'Your phone is ringing: pick it up and the customer is dialled.';
    case 'on-call':
      return 'On the call';
    case 'ended':
      return 'Call ended';
    case 'not-answered':
      return status === VoiceCallStatus.Busy ? 'The line was busy' : 'Nobody answered';
    default:
      return error?.trim() ? `The call failed: ${error.trim()}` : 'The call failed';
  }
}

/** m:ss, or h:mm:ss from an hour. */
export function clockText(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
}
