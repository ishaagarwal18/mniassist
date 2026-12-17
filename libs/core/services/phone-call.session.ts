import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { CallLogDto } from '@autoreach/api/voice';
import { CallService } from '@autoreach/api/voice/call.service';
import { ToastService } from '../ui/toast.service';
import {
  PhoneCallPhase,
  clockText,
  isPhoneCallOver,
  phoneCallPhase,
  phoneCallText,
} from './phone-call.logic';

/** How often the app asks the server how the call is going. The provider's status callbacks land on the call record. */
const POLL_MS = 2500;
/** A call whose status never moves on (a lost callback) is no longer shown as live after this long. */
const GIVE_UP_MS = 15 * 60_000;

/**
 * The rep's own phone call, as a click-to-call from the app: their phone rings first and the customer is dialled when they pick up,
 * which on its own shows nothing in the web app. This watches the call record and drives the call bar, so the rep sees
 * "your phone is ringing", "on the call 0:42" and how it ended, as they do for a WhatsApp call.
 */
@Injectable({ providedIn: 'root' })
export class PhoneCallSession {
  private readonly api = inject(CallService);
  private readonly toast = inject(ToastService);

  private timer: ReturnType<typeof setTimeout> | null = null;
  private tick: ReturnType<typeof setInterval> | null = null;
  private watching: string | null = null;
  private onCallSince: number | null = null;
  private startedWatching = 0;

  /** The call being shown: live, or just ended and not yet dismissed. */
  readonly call = signal<CallLogDto | null>(null);
  private readonly now = signal(Date.now());

  readonly phase = computed<PhoneCallPhase | null>(() => {
    const c = this.call();
    return c ? phoneCallPhase(c.status) : null;
  });
  readonly over = computed(() => {
    const p = this.phase();
    return p ? isPhoneCallOver(p) : false;
  });
  readonly text = computed(() => {
    const c = this.call();
    const p = this.phase();
    return c && p ? phoneCallText(p, c.status, c.errorMessage) : '';
  });
  /** Time on the call: counting while it is live, the provider's figure once it is over. */
  readonly elapsed = computed(() => {
    const c = this.call();
    if (!c) return '';
    if (this.over()) return c.durationSeconds > 0 ? clockText(c.durationSeconds) : '';
    if (this.phase() !== 'on-call' || this.onCallSince === null) return '';
    return clockText((this.now() - this.onCallSince) / 1000);
  });

  /** Starts watching a call the app has just placed. */
  begin(call: CallLogDto): void {
    this.stop();
    this.call.set(call);
    this.watching = call.id;
    this.startedWatching = Date.now();
    this.onCallSince = null;
    this.noteStage(call);
    if (!this.over()) {
      this.tick = setInterval(() => this.now.set(Date.now()), 1000);
      this.schedule();
    }
  }

  dismiss(): void {
    this.stop();
    this.call.set(null);
  }

  private stop(): void {
    if (this.timer) clearTimeout(this.timer);
    if (this.tick) clearInterval(this.tick);
    this.timer = null;
    this.tick = null;
    this.watching = null;
  }

  private schedule(): void {
    this.timer = setTimeout(() => void this.poll(), POLL_MS);
  }

  private async poll(): Promise<void> {
    const id = this.watching;
    if (!id) return;
    try {
      const fresh = await firstValueFrom(this.api.get(id, { skipHandleError: true }));
      if (this.watching !== id) return;
      const before = this.phase();
      this.call.set(fresh);
      if (this.phase() !== before) this.noteStage(fresh);
    } catch {
      // A missed poll is not the end of the call; the next one tries again.
    }
    if (this.watching !== id) return;
    if (this.over()) {
      this.stop();
      this.announceEnd();
    } else if (Date.now() - this.startedWatching > GIVE_UP_MS) {
      this.stop();
    } else {
      this.schedule();
    }
  }

  private noteStage(c: CallLogDto): void {
    if (this.phase() === 'on-call' && this.onCallSince === null) {
      const started = c.startedAtUtc ? Date.parse(c.startedAtUtc) : NaN;
      this.onCallSince = Number.isFinite(started) && started <= Date.now() ? started : Date.now();
    }
  }

  private announceEnd(): void {
    const c = this.call();
    if (!c) return;
    const who = c.contactName || 'the customer';
    switch (this.phase()) {
      case 'ended':
        this.toast.success(
          `Call with ${who} ended${this.elapsed() ? ` (${this.elapsed()})` : ''}.`,
          'Call ended',
        );
        break;
      case 'not-answered':
        this.toast.warning(`${this.text()}: ${who}.`, 'Call not connected');
        break;
      default:
        this.toast.error(this.text(), 'Call failed');
    }
  }
}
