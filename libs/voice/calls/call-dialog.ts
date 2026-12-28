import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { PhoneCallSession } from '@autoreach/core/services/phone-call.session';
import { SoftphoneService } from '@autoreach/core/services/softphone.service';
import { CallLogDto, CallSetupDto } from '@autoreach/api/voice';
import { ArButton, ArDialog } from '@autoreach/ui';
import { errorMessage } from '@autoreach/core/util/error-message';
import { CallGateway } from './call-gateway';
import { displayNumber, looksLikeNumber, toE164Digits } from './call-logic';

/**
 * Calling a contact from the app. Two ways to be on the line: the rep's own phone rings first and Exotel bridges the two once they
 * pick up ("Ring my phone"), or the browser itself is the phone ("Call in browser") — the second only offered once the workspace
 * has the in-browser phone turned on. Either way the customer sees the workspace's business number, not the rep's own.
 */
@Component({
  selector: 'ar-call-dialog',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog [title]="'Call ' + contactName()" (dismiss)="closed.emit(started())">
      @if (loading()) {
        <p class="cd__hint">Checking that calling is set up…</p>
      } @else if (started(); as call) {
        <p class="cd__ok" role="status">
          Ringing <strong>{{ ringing() }}</strong> now. Pick up, and we connect {{ contactName() }}.
          Watch the call in the bar at the bottom right of the screen: it shows when your phone is
          ringing, who you are on with and for how long. The call shows in the log when it ends, and
          you can say how it went then.
        </p>
      } @else if (softphoneStarted()) {
        <p class="cd__ok" role="status">
          Calling {{ contactName() }} from the in-browser phone. Watch the phone bar in the corner.
        </p>
      } @else if (setup(); as s) {
        @if (softphone.configured()) {
          <div class="cd__seg" role="group" aria-label="How to call">
            <button type="button" [class.on]="mode() === 'browser'" (click)="mode.set('browser')">
              Call in browser
            </button>
            <button type="button" [class.on]="mode() === 'phone'" (click)="mode.set('phone')">
              Ring my phone
            </button>
          </div>
        }

        @if (mode() === 'browser') {
          <p class="cd__hint">
            The call opens in the phone bar at the bottom of the screen. No separate phone needed —
            {{ contactName() }} sees the workspace's business number.
          </p>
        } @else if (!s.channelReady) {
          <p class="cd__err" role="alert">
            Calling is not set up yet ({{ s.channelProblem }}). An administrator connects the Exotel
            account under Channels.
          </p>
        } @else {
          <p class="cd__hint">
            Your phone rings first. When you answer, {{ contactName() }} is rung and connected to
            you. They see the business number, not yours.
          </p>
          @if (!softphone.configured()) {
            <p class="cd__hint">
              To call from this browser instead, an administrator turns on the In-browser phone for
              the Exotel line under Phone &amp; calls, Voice / IVR.
            </p>
          }

          <label class="ar-field" for="cd-number">
            <span class="ar-field__label">Ring me on</span>
            <input
              required
              id="cd-number"
              class="ar-field__input"
              inputmode="tel"
              autocomplete="tel"
              placeholder="98123 45678"
              [value]="number()"
              (input)="number.set($any($event.target).value)"
            />
          </label>
          @if (number().trim() && !numberOk()) {
            <p class="cd__err">That does not look like a phone number.</p>
          }
          @if (changed()) {
            <label class="cd__chk" for="cd-save">
              <input
                id="cd-save"
                type="checkbox"
                [checked]="save()"
                (change)="save.set($any($event.target).checked)"
              />
              <span>Use this number from now on</span>
            </label>
          }

          <label class="cd__chk" for="cd-record">
            <input
              id="cd-record"
              type="checkbox"
              [checked]="record()"
              (change)="record.set($any($event.target).checked)"
            />
            <span>Record the call</span>
          </label>
          @if (record()) {
            <p class="cd__hint">
              Tell the customer the call is being recorded. Recording without their agreement is not
              allowed.
            </p>
          }
        }
      }

      @if (error(); as msg) {
        <p class="cd__err" role="alert">{{ msg }}</p>
      }

      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit(started())">
          {{ started() || softphoneStarted() ? 'Done' : 'Cancel' }}
        </button>
        @if (!started() && !softphoneStarted() && mode() === 'browser') {
          <button
            ar-button
            type="button"
            variant="primary"
            icon="phone"
            [disabled]="busy()"
            (click)="startBrowserCall()"
          >
            {{ busy() ? 'Calling…' : 'Call now' }}
          </button>
        } @else if (!started() && !softphoneStarted() && setup()?.channelReady) {
          <button
            ar-button
            type="button"
            variant="primary"
            icon="phone"
            [disabled]="busy() || !canStart()"
            (click)="start()"
          >
            {{ busy() ? 'Calling…' : 'Call now' }}
          </button>
        }
      </div>
    </ar-dialog>
  `,
  styles: `
    .cd__hint {
      margin: 0 0 var(--ar-space-2h);
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-600);
    }
    .cd__ok {
      margin: 0;
      padding: var(--ar-space-2h) var(--ar-space-3);
      border-radius: var(--ar-radius-control);
      background: var(--ar-bg-100);
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-800);
    }
    .cd__err {
      margin: var(--ar-space-2) 0 0;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      background: var(--ar-red-100);
      color: var(--ar-red-600);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
    }
    .cd__chk {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      margin: var(--ar-space-1h) 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .cd__seg {
      display: inline-flex;
      margin-bottom: var(--ar-space-2h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      overflow: hidden;
    }
    .cd__seg button {
      padding: var(--ar-space-1h) var(--ar-space-3);
      background: var(--ar-white);
      border: 0;
      cursor: pointer;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-600);
    }
    .cd__seg button.on {
      background: var(--ar-inverse-bg);
      color: var(--ar-inverse-fg);
    }
  `,
})
export class ArCallDialog implements OnInit {
  private readonly api = inject(CallGateway).api;
  protected readonly softphone = inject(SoftphoneService);
  private readonly phoneCalls = inject(PhoneCallSession);

  readonly contactId = input.required<string>();
  readonly contactName = input('the customer');
  /** The deal the call is about, so it lands on the deal's history. */
  readonly enquiryId = input<string | null>(null);
  /** Emitted on close with the call if one was started, so the page behind can refresh. */
  readonly closed = output<CallLogDto | null>();

  protected readonly setup = signal<CallSetupDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly number = signal('');
  protected readonly save = signal(false);
  protected readonly record = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly started = signal<CallLogDto | null>(null);
  protected readonly softphoneStarted = signal(false);
  protected readonly mode = signal<'phone' | 'browser'>('phone');

  protected readonly numberOk = computed(() => looksLikeNumber(this.number()));
  protected readonly canStart = computed(() => this.numberOk());
  /** Typing a number other than the one on file offers to keep it. */
  protected readonly changed = computed(() => {
    const on = (this.setup()?.myNumber ?? '').replace(/\D/g, '');
    return this.numberOk() && this.number().replace(/\D/g, '').slice(-10) !== on.slice(-10);
  });
  protected readonly ringing = computed(
    () => displayNumber(this.setup()?.myNumber) || this.number().trim(),
  );

  async ngOnInit(): Promise<void> {
    void this.softphone.ensureConnected();
    try {
      const s = await firstValueFrom(this.api.getSetup());
      this.setup.set(s);
      this.number.set(s.myNumber ? displayNumber(s.myNumber) : '');
    } catch (e: unknown) {
      this.error.set(errorMessage(e, 'Could not check whether calling is set up.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async start(): Promise<void> {
    if (!this.canStart() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const call = await firstValueFrom(
        this.api.start({
          contactId: this.contactId(),
          enquiryId: this.enquiryId(),
          repNumber: this.number().trim(),
          saveNumber: this.save() || !this.setup()?.myNumber,
          record: this.record(),
        }),
      );
      // What was rung is what the rep typed, as the server normalised it.
      this.setup.update((s) => (s ? { ...s, myNumber: toE164Digits(this.number()) } : s));
      this.started.set(call);
      // The status of the call shows in the bar at the bottom of the screen, so it stays visible after this dialog is closed.
      this.phoneCalls.begin(call);
    } catch (e: unknown) {
      this.error.set(errorMessage(e, 'The call could not be placed.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async startBrowserCall(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.softphone.dial({
        contactId: this.contactId(),
        contactName: this.contactName(),
        enquiryId: this.enquiryId(),
      });
      const failure = this.softphone.error();
      if (failure) {
        this.error.set(failure);
      } else {
        this.softphoneStarted.set(true);
      }
    } finally {
      this.busy.set(false);
    }
  }
}
