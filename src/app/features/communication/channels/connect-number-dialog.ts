import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ChannelService as ChannelApi } from '../../../proxy/channels';
import { OnboardingStep } from '../../../proxy/channels/onboarding-step.enum';
import type { OnboardingSessionDto } from '../../../proxy/channels/models';
import { ArButton, ArDialog, ArPasswordField, ArTabs } from '../../../ui';
import { ToastService } from '../../../core/ui/toast.service';
import { ChannelService as ChannelStore } from '../../../core/services/channel.service';
import {
  type EmbeddedSignupFinish,
  FacebookSdkError,
  parseEmbeddedSignupMessage,
} from './facebook-sdk';
import { FacebookSignupService } from './facebook-signup.service';

const STEP_LABEL: Record<OnboardingStep, string> = {
  [OnboardingStep.FacebookLogin]: 'Sign in with Facebook',
  [OnboardingStep.WabaCreated]: 'Create the WhatsApp Business Account',
  [OnboardingStep.NumberVerified]: 'Verify the phone number',
  [OnboardingStep.AccessGranted]: 'Grant MNI Assist access',
  [OnboardingStep.WebhooksSubscribed]: 'Subscribe to webhooks',
  [OnboardingStep.NumberRegistered]: 'Register the number on the Cloud API',
  [OnboardingStep.MetadataRead]: 'Read the number metadata',
  [OnboardingStep.StarterTemplatesSubmitted]: 'Submit the starter templates',
};

const PROVIDER_LABELS: readonly string[] = [
  'New WhatsApp number',
  'From another BSP',
  'Existing Cloud API account',
  'Keep my WhatsApp Business app',
];

/**
 * The "connect a number" entry point: Meta's embedded signup, or attaching an account that is
 * already on the Cloud API. Embedded signup cannot complete in one dialog — it hands off to
 * Facebook's popup and resumes from a session record afterward.
 */
@Component({
  selector: 'ar-connect-number-dialog',
  imports: [ArDialog, ArButton, ArPasswordField, ArTabs, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog title="Connect a WhatsApp number" (dismiss)="close.emit()">
      <ar-tabs
        [tabs]="providerTabs"
        [active]="provider()"
        (activeChange)="selectProvider($event)"
      />

      @if (provider() !== providerTabs[2]) {
        @if (coexistence()) {
          <p class="cn__p">
            Use the same number in the WhatsApp Business app and in AutoReach. The number is not
            moved: it stays on the app, and Meta shares your recent one-to-one chats and contacts
            with AutoReach.
          </p>
          <ol class="cn__steps">
            <li>
              Sign in with Meta. Installing WhatsApp Business does not need a Facebook account, but
              connecting it here does: the business owner or an admin signs in with Meta to allow
              AutoReach access.
            </li>
            <li>
              Choose your WhatsApp Business app number and follow Meta’s Connect prompts in the app
              (version 2.24.17 or later). You choose whether to share your chat history.
            </li>
            <li>
              Keep the WhatsApp Business app open while your chats and contacts sync. Meta allows up
              to 24 hours.
            </li>
          </ol>
          <ul class="cn__steps">
            <li>
              The regular WhatsApp Messenger app cannot share a number with AutoReach. Use a
              separate number for Messenger.
            </li>
            <li>
              Groups are not synced, and some WhatsApp Business app tools have no equivalent in
              AutoReach.
            </li>
            <li>Linked devices may need to be linked again after connecting.</li>
            <li>
              Messages sent from AutoReach on this number go out at up to 20 per second, are billed
              at WhatsApp Business Platform rates, and follow the customer-service window rules.
            </li>
          </ul>
          <p class="cn__p">
            <a class="cn__link" routerLink="/channels/migrate" (click)="close.emit()"
              >Open guided number migration</a
            >
          </p>
        } @else {
          <ol class="cn__steps">
            @if (provider() === providerTabs[1]) {
              <li>
                Sign in with the Meta account that manages your current WhatsApp account. Select its
                existing business portfolio, WhatsApp account and number, then allow AutoReach
                access.
              </li>
            } @else {
              <li>Sign in with Meta and follow the prompts to add your WhatsApp number.</li>
            }
            <li>Enter the number’s WhatsApp security PIN to finish connecting.</li>
          </ol>
          @if (provider() === providerTabs[1]) {
            <p class="cn__p">
              Meta now onboards existing provider numbers by sharing the WhatsApp account with
              AutoReach. If the account is not listed, ask its business admin to share it with the
              Meta business shown during signup, then try again. The current provider may remain
              connected until its access or message routing is changed in Meta.
            </p>
            <p class="cn__p">
              Want to move the number off your current provider instead? The guided number migration
              switches the old provider off once the number is registered here.
            </p>
            <p class="cn__p">
              <a class="cn__link" routerLink="/channels/migrate" (click)="close.emit()"
                >Open guided number migration</a
              >
            </p>
          } @else {
            <p class="cn__p">Meta opens its secure sign-in window. Return here when you finish.</p>
          }
        }

        @if (metaBusy()) {
          <p class="cn__status" role="status">{{ metaBusyLabel() }}</p>
        }

        @if (metaSession(); as s) {
          @if (s.completed) {
            <p class="cn__status" role="status">Your WhatsApp number is connected.</p>
          }
          @if (s.error) {
            <p class="cn__err">{{ s.error }}</p>
          }
          @if (!s.completed && !s.signup) {
            <p class="cn__err">
              WhatsApp connection is not available yet. Please contact your administrator.
            </p>
          }
          @if (!s.completed && pendingSignup()) {
            <p class="cn__status">Facebook sign-in complete. Add your PIN to finish.</p>
            <label class="cn__field">
              <span>WhatsApp security PIN (6 digits)</span>
              <ar-password-field>
                <input
                  class="ar-field__input cn__pin"
                  name="twoStepPin"
                  type="password"
                  inputmode="numeric"
                  autocomplete="off"
                  maxlength="6"
                  aria-describedby="whatsapp-pin-help"
                  [value]="pin()"
                  (input)="pin.set($any($event.target).value)"
                />
              </ar-password-field>
              <small id="whatsapp-pin-help">
                If this number already has a WhatsApp PIN, use it. Otherwise, choose six digits and
                keep them safe. This is not the verification code sent by SMS.
              </small>
            </label>
          }
        }
        @if (preparationError(); as error) {
          <p class="cn__err" role="alert">{{ error }}</p>
        }
      } @else {
        <p class="cn__p">
          Connect a number that is already registered with Meta Cloud API. Your number and security
          PIN stay unchanged.
        </p>
        <label class="cn__field">
          <span>WhatsApp Business Account ID</span>
          <input
            class="ar-field__input"
            name="existingWabaId"
            inputmode="numeric"
            maxlength="64"
            [value]="existingWabaId()"
            (input)="existingWabaId.set($any($event.target).value)"
          />
        </label>
        <label class="cn__field">
          <span>Phone number ID</span>
          <input
            class="ar-field__input"
            name="existingPhoneId"
            inputmode="numeric"
            maxlength="64"
            [value]="existingPhoneId()"
            (input)="existingPhoneId.set($any($event.target).value)"
          />
          <small>Use the ID shown in WhatsApp Manager, not the phone number itself.</small>
        </label>
        <label class="cn__field">
          <span>Meta system-user access token</span>
          <ar-password-field>
            <input
              class="ar-field__input"
              name="existingAccessToken"
              type="password"
              autocomplete="off"
              maxlength="4096"
              spellcheck="false"
              [value]="existingToken()"
              (input)="existingToken.set($any($event.target).value)"
            />
          </ar-password-field>
          <small
            >Use a token for this Meta app with WhatsApp management and messaging permissions and
            access to this account. It is stored securely and never displayed after
            connection.</small
          >
        </label>
        @if (existingError()) {
          <p class="cn__err" role="alert">{{ existingError() }}</p>
        }
        @if (existingBusy()) {
          <p class="cn__status" role="status">Validating your account with Meta…</p>
        }
      }

      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="close.emit()">Close</button>
        @if (provider() !== providerTabs[2]) {
          @if (metaSession(); as s) {
            @if (!s.completed && pendingSignup()) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="metaBusy() || !pinValid()"
                (click)="connectMetaNumber()"
              >
                {{ metaBusy() ? 'Connecting…' : 'Connect number' }}
              </button>
            } @else if (!s.completed && s.signup && facebookReady()) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="metaBusy()"
                (click)="signupWithFacebook()"
              >
                {{
                  metaBusy()
                    ? 'Waiting for Facebook…'
                    : facebookRetry()
                      ? 'Try Facebook again'
                      : 'Continue with Facebook'
                }}
              </button>
            }
          }
          @if (
            !facebookReady() &&
            !metaSession()?.completed &&
            (!metaSession() || metaSession()?.signup)
          ) {
            <button
              ar-button
              type="button"
              variant="primary"
              [disabled]="metaBusy()"
              (click)="startMeta()"
            >
              {{ metaBusy() ? 'Preparing Facebook…' : 'Try again' }}
            </button>
          }
        } @else {
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="existingBusy() || !existingValid()"
            (click)="connectExisting()"
          >
            {{ existingBusy() ? 'Connecting…' : 'Connect existing number' }}
          </button>
        }
      </div>
    </ar-dialog>
  `,
  styles: `
    .cn__p {
      margin: 0 0 12px;
      font: 400 var(--ar-fs-sm)/1.6 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .cn__link {
      color: var(--ar-ink-900);
      text-decoration: underline;
    }
    .cn__steps {
      margin: 0 0 12px;
      padding-left: 20px;
      font: 400 var(--ar-fs-sm)/1.7 var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    ar-tabs {
      margin-bottom: 12px;
    }
    .cn__status {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .cn__err {
      margin: 6px 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-warn-600);
    }
    .cn__field {
      display: grid;
      gap: 4px;
      margin: 12px 0 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .cn__field small {
      font: 400 var(--ar-fs-xs)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .cn__pin {
      max-width: 160px;
      letter-spacing: 0.3em;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class ArConnectNumberDialog implements OnInit {
  private readonly toasts = inject(ToastService);
  private readonly api = inject(ChannelApi);
  private readonly channels = inject(ChannelStore);
  private readonly facebook = inject(FacebookSignupService);

  constructor() {
    // The signup popup reports the WABA and number it set up by postMessage, separately from
    // the OAuth code FB.login hands back.
    const onMessage = (event: MessageEvent) => {
      const parsed = parseEmbeddedSignupMessage(event);
      if (!parsed || !this.acceptingSignupEvents) return;
      if (parsed.kind === 'finish') {
        this.signupFinish = parsed.data;
        this.finishWaiter?.(parsed.data);
      } else if (parsed.kind === 'cancel') {
        this.signupCancelled = parsed.step ?? 'cancelled';
      } else {
        this.signupError = parsed.message ?? 'Meta reported an error during signup.';
      }
    };
    window.addEventListener('message', onMessage);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('message', onMessage);
      this.destroyed = true;
      this.pendingSignup.set(null);
      this.pin.set('');
      this.existingToken.set('');
    });
  }

  ngOnInit(): void {
    void this.startMeta();
  }

  readonly close = output<void>();

  protected readonly providerTabs = PROVIDER_LABELS;
  protected readonly provider = signal<string>(PROVIDER_LABELS[0]);
  /** Keep the number on the WhatsApp Business app and connect it here too (Meta coexistence), not move it. */
  protected readonly coexistence = computed(() => this.provider() === PROVIDER_LABELS[3]);

  protected selectProvider(tab: string): void {
    if (tab === this.provider()) return;
    this.provider.set(tab);
    // What one route collected must never be finished by another: a coexistence sign-in has no PIN and
    // a standard one cannot be completed as coexistence.
    this.pendingSignup.set(null);
    this.pin.set('');
    this.facebookRetry.set(false);
    this.patchMetaError('');
  }

  protected readonly existingWabaId = signal('');
  protected readonly existingPhoneId = signal('');
  protected readonly existingToken = signal('');
  protected readonly existingBusy = signal(false);
  protected readonly existingError = signal('');
  protected readonly existingValid = computed(
    () =>
      /^[0-9]{1,64}$/.test(this.existingWabaId().trim()) &&
      /^[0-9]{1,64}$/.test(this.existingPhoneId().trim()) &&
      !!this.existingToken().trim(),
  );

  protected async connectExisting(): Promise<void> {
    if (!this.existingValid() || this.existingBusy()) return;
    this.existingBusy.set(true);
    this.existingError.set('');
    const input = {
      wabaId: this.existingWabaId().trim(),
      phoneNumberId: this.existingPhoneId().trim(),
      accessToken: this.existingToken().trim(),
    };
    this.existingToken.set('');
    try {
      const channel = await firstValueFrom(this.api.connectExisting(input));
      if (this.destroyed) return;
      this.channels.reload();
      this.toasts.success(`${channel.displayPhoneNumber} connected.`, 'Existing WhatsApp account');
      this.close.emit();
    } catch {
      if (!this.destroyed)
        this.existingError.set(
          'The account could not be connected. Check that the IDs belong together, the number is registered with Cloud API, and the token has access and both WhatsApp permissions. Enter the token again to retry.',
        );
    } finally {
      input.accessToken = '';
      this.existingBusy.set(false);
    }
  }

  // ---- Meta embedded signup ------------------------------------------------

  protected readonly metaBusy = signal(false);
  protected readonly metaBusyLabel = signal('Working…');
  protected readonly metaSession = signal<{
    id?: string;
    completed: boolean;
    nextLabel: string;
    error?: string;
    /** Present when the platform has a Meta app and Embedded Signup configuration. */
    signup?: {
      appId: string;
      configId: string;
      /** The configuration made for WhatsApp Business app onboarding, when the platform has one. */
      coexistenceConfigId?: string;
      graphVersion: string;
    };
  } | null>(null);
  protected readonly pin = signal('');
  protected readonly pinValid = computed(() => /^[0-9]{6}$/.test(this.pin()));
  protected readonly facebookReady = signal(false);
  protected readonly facebookRetry = signal(false);
  protected readonly preparationError = signal<string | null>(null);
  // Keep the one-time authorization code and PIN in this dialog's memory only.
  protected readonly pendingSignup = signal<{
    sessionId: string;
    authorizationCode: string;
    finish: EmbeddedSignupFinish;
  } | null>(null);
  private acceptingSignupEvents = false;
  private destroyed = false;

  private signupFinish: EmbeddedSignupFinish | null = null;
  private signupCancelled: string | null = null;
  private signupError: string | null = null;
  private finishWaiter: ((d: EmbeddedSignupFinish) => void) | null = null;

  protected async startMeta(): Promise<void> {
    if (this.metaBusy()) return;
    this.facebookReady.set(false);
    this.preparationError.set(null);

    this.metaBusy.set(true);
    this.metaBusyLabel.set('Preparing Facebook sign-in…');
    try {
      let dto;
      try {
        dto = await firstValueFrom(this.api.getOrStartOnboarding());
      } catch (e) {
        // The server refused or could not be reached: say so, not "Facebook could not load".
        const message = (e as { error?: { error?: { message?: string } } })?.error?.error?.message;
        this.preparationError.set(
          message
            ? `WhatsApp setup could not start: ${message}`
            : 'WhatsApp setup could not start. Check your connection, then choose Try again.',
        );
        return;
      }
      this.applyMetaSession(dto);
      const signup = this.metaSession()?.signup;
      // Loaded now so the click on "Continue with Facebook" can open the popup straight away.
      if (signup && dto.completedAtUtc == null) {
        await this.facebook.prepare(signup.appId, signup.graphVersion);
        if (!this.destroyed) this.facebookReady.set(true);
      }
    } catch (e) {
      // Facebook's script itself did not load. Almost always the browser blocking
      // connect.facebook.net (tracker or ad blocking), rarely the network.
      this.preparationError.set(
        e instanceof FacebookSdkError
          ? 'Facebook sign-in could not load. Your browser or network blocked Facebook ' +
              '(connect.facebook.net): turn off tracking prevention, ad blocking or privacy ' +
              'shields for this site, or use another browser, then choose Try again.'
          : 'Facebook sign-in could not load. Check your connection, then choose Try again.',
      );
    } finally {
      this.metaBusy.set(false);
    }
  }

  /** Opens Meta's popup (must run straight from the click), then finishes the setup server-side. */
  protected async signupWithFacebook(): Promise<void> {
    const session = this.metaSession();
    if (!session?.id || !session.signup || !this.facebookReady() || this.metaBusy()) return;

    this.signupFinish = null;
    this.signupCancelled = null;
    this.signupError = null;
    this.acceptingSignupEvents = true;
    this.patchMetaError('');
    this.metaBusy.set(true);
    this.metaBusyLabel.set('Finish sign-in in the Facebook window…');
    try {
      const coexistence = this.coexistence();
      const { code, status } = await this.facebook.launch(
        coexistence
          ? (session.signup.coexistenceConfigId ?? session.signup.configId)
          : session.signup.configId,
        { coexistence },
      );
      if (this.destroyed) return;
      if (!code) {
        if (status === 'sdk_missing') {
          this.facebookReady.set(false);
          this.preparationError.set(
            'Facebook sign-in is not ready. Choose Try again to prepare it.',
          );
          return;
        }
        this.patchMetaError(
          this.signupError ??
            (this.signupCancelled
              ? 'Facebook sign-in was cancelled. Choose Try Facebook again when you are ready.'
              : 'Facebook sign-in did not finish. Choose Try Facebook again to continue.'),
        );
        this.facebookRetry.set(true);
        return;
      }
      const finish = this.signupFinish ?? (await this.waitForFinish(8000));
      if (this.destroyed) return;
      if (!finish) {
        this.patchMetaError(
          'Facebook did not return your number details. Choose Try Facebook again.',
        );
        this.facebookRetry.set(true);
        return;
      }
      if (!finish.businessId) {
        this.patchMetaError(
          'Facebook did not return your business details. Choose Try Facebook again.',
        );
        this.facebookRetry.set(true);
        return;
      }

      if (coexistence) {
        if (!finish.coexistence) {
          this.patchMetaError(
            'Meta did not connect your WhatsApp Business app number. Choose Try Facebook again and pick your WhatsApp Business app number.',
          );
          this.facebookRetry.set(true);
          return;
        }
        await this.connectCoexistence(session.id, code, finish);
        return;
      }
      if (finish.coexistence || !finish.phoneNumberId) {
        this.patchMetaError(
          'Facebook did not return your number details. Choose Try Facebook again.',
        );
        this.facebookRetry.set(true);
        return;
      }

      this.pendingSignup.set({ sessionId: session.id, authorizationCode: code, finish });
    } catch (e) {
      this.facebookRetry.set(true);
      this.setMetaError(e, 'Facebook sign-in could not finish. Choose Try Facebook again.');
    } finally {
      this.acceptingSignupEvents = false;
      this.metaBusy.set(false);
    }
  }

  /** The WhatsApp Business app route: no PIN and no registration, the number stays on the app. */
  private async connectCoexistence(
    sessionId: string,
    code: string,
    finish: EmbeddedSignupFinish,
  ): Promise<void> {
    this.metaBusyLabel.set('Connecting your WhatsApp Business app number…');
    try {
      const dto = await firstValueFrom(
        this.api.completeCoexistenceSignup(sessionId, {
          authorizationCode: code,
          wabaId: finish.wabaId,
          phoneNumberId: finish.phoneNumberId,
          businessPortfolioId: finish.businessId!,
        }),
      );
      this.applyMetaSession(dto);
      if (dto.completedAtUtc != null) {
        this.channels.reload();
        this.toasts.success(
          'Number connected. Keep the WhatsApp Business app open while your chats and contacts sync, which can take up to 24 hours.',
          'Connect a number',
        );
      }
    } catch (e) {
      this.facebookRetry.set(true);
      this.setMetaError(e, 'The number could not be connected. Try again.');
    }
  }

  protected async connectMetaNumber(): Promise<void> {
    const pending = this.pendingSignup();
    if (!pending || !this.pinValid() || this.metaBusy()) return;
    this.metaBusy.set(true);
    this.patchMetaError('');
    try {
      this.metaBusyLabel.set('Connecting the number…');
      const dto = await firstValueFrom(
        this.api.completeEmbeddedSignup(pending.sessionId, {
          authorizationCode: pending.authorizationCode,
          wabaId: pending.finish.wabaId,
          phoneNumberId: pending.finish.phoneNumberId!,
          businessPortfolioId: pending.finish.businessId!,
          twoStepPin: this.pin(),
        }),
      );
      this.applyMetaSession(dto);
      if (dto.completedAtUtc != null) {
        this.pendingSignup.set(null);
        this.pin.set('');
        this.channels.reload();
        this.toasts.success(
          'Number connected. The starter templates are on the Templates page as drafts.',
          'Connect a number',
        );
      }
    } catch (e) {
      this.setMetaError(e, 'The number could not be connected. Try again.');
    } finally {
      this.metaBusy.set(false);
    }
  }

  private waitForFinish(ms: number): Promise<EmbeddedSignupFinish | null> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.finishWaiter = null;
        resolve(null);
      }, ms);
      this.finishWaiter = (d) => {
        clearTimeout(timer);
        this.finishWaiter = null;
        resolve(d);
      };
    });
  }

  private applyMetaSession(dto: OnboardingSessionDto): void {
    const appId = dto.metaAppId?.trim();
    const configId = dto.embeddedSignupConfigurationId?.trim();
    this.metaSession.set({
      id: dto.id,
      completed: dto.completedAtUtc != null,
      nextLabel: dto.nextStep != null ? STEP_LABEL[dto.nextStep] : '—',
      error: dto.lastError ?? undefined,
      signup:
        appId && configId
          ? {
              appId,
              configId,
              coexistenceConfigId: dto.coexistenceConfigurationId?.trim() || undefined,
              graphVersion: dto.graphVersion?.trim() || 'v27.0',
            }
          : undefined,
    });
  }

  private patchMetaError(error: string): void {
    const s = this.metaSession();
    if (s) this.metaSession.set({ ...s, error });
  }

  private setMetaError(e: unknown, fallback: string): void {
    const message = (e as { error?: { error?: { message?: string } } })?.error?.error?.message;
    const s = this.metaSession();
    if (s) this.metaSession.set({ ...s, error: message ?? fallback });
    else this.toasts.warning(message ?? fallback, 'Connect a number');
  }
}
