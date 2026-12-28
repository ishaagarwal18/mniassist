import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  SmsChannelDto,
  SmsChannelService,
  SmsProvider,
} from '@autoreach/api/sms/sms-channel.service';
import { ArButton, ArPasswordField } from '@autoreach/ui';

const PROVIDERS: { value: SmsProvider; label: string; note: string }[] = [
  {
    value: SmsProvider.Exotel,
    label: 'Exotel',
    note: 'Sends the DLT template ID with the message text. Uses your Exotel API key, token and account SID.',
  },
  {
    value: SmsProvider.Msg91,
    label: 'MSG91',
    note: 'Sends through an MSG91 flow made from each DLT template. Uses your MSG91 auth key.',
  },
];

/**
 * SMS set-up (Exotel or MSG91, plus India's DLT): the sender ID the messages come from, and the DLT templates the operator
 * registered. Templates are approved on the DLT portal, not here; this page records the result so only approved
 * ones can be sent.
 */
@Component({
  selector: 'ar-sms-setup',
  imports: [ArTopbar, ArButton, ArPasswordField, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../ui/work-page.scss',
  styles: `
    .sms-providers {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--ar-space-2h);
      margin: var(--ar-space-1) 0 var(--ar-space-3h);
    }
    .sms-provider {
      display: flex;
      gap: var(--ar-space-2h);
      align-items: flex-start;
      padding: var(--ar-space-3) var(--ar-space-3h);
      border: 1px solid var(--ar-line-300);
      border-radius: var(--ar-radius-card);
      background: var(--ar-white);
      cursor: pointer;
    }
    .sms-provider input {
      margin-top: var(--ar-space-1);
      accent-color: var(--ar-primary);
    }
    .sms-provider > span {
      display: grid;
      gap: var(--ar-space-0h);
    }
    .sms-provider--on {
      border-color: var(--ar-blue-500);
      background: var(--ar-blue-100);
    }
    .sms-provider__tag {
      margin-left: var(--ar-space-1h);
      padding: 1px var(--ar-space-1h);
      border-radius: var(--ar-radius-chip);
      background: var(--ar-bg-50);
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
      font-weight: 600;
    }
  `,
  template: `
    <ar-topbar
      title="SMS set-up"
      subtitle="Provider and sender ID"
      help="Every SMS in India must use a sender ID and a template registered on the DLT portal. Add them here exactly as registered."
    />
    <div class="wp">
      <section class="wp__card">
        <h2 class="wp__title">SMS provider and sender</h2>
        <p class="wp__muted">
          Choose who sends your SMS, then enter the 6-character header registered on DLT (for
          example MNIAUT) and that provider's API details.
          @if (channel(); as c) {
            Current:
            <strong translate="no">{{ c.senderId === 'PENDNG' ? 'not set' : c.senderId }}</strong>
            through <strong translate="no">{{ providerLabel(c.provider) }}</strong
            >.
          }
        </p>
        @if (channel()?.setupProblem; as problem) {
          <p class="wp__error">Not ready to send: {{ problem }}.</p>
        }
        <div class="sms-providers" role="radiogroup" aria-label="SMS provider">
          @for (p of providers; track p.value) {
            <label class="sms-provider" [class.sms-provider--on]="provider() === p.value">
              <input
                type="radio"
                name="sms-provider"
                [checked]="provider() === p.value"
                (change)="provider.set(p.value)"
              />
              <span>
                <span
                  ><strong translate="no">{{ p.label }}</strong>
                  @if (p.value === exotel) {
                    <span class="sms-provider__tag">Default</span>
                  }
                </span>
                <span class="wp__sub">{{ p.note }}</span>
              </span>
            </label>
          }
        </div>
        @if (switching()) {
          <p class="wp__muted">
            Switching provider clears the saved API credential: enter the new provider's details.
          </p>
        }
        <div class="wp__grid">
          <label class="wp__field">
            <span>Sender ID</span>
            <input
              class="ar-field__input"
              maxlength="16"
              [value]="senderId()"
              (input)="senderId.set($any($event.target).value.toUpperCase())"
            />
          </label>
          <label class="wp__field">
            <span>DLT entity ID{{ provider() === exotel ? '' : ' (optional)' }}</span>
            <input
              class="ar-field__input"
              maxlength="32"
              placeholder="Principal Entity ID from the DLT portal"
              [value]="dltEntityId()"
              (input)="dltEntityId.set($any($event.target).value.trim())"
            />
          </label>
          @if (provider() === exotel) {
            <label class="wp__field">
              <span>Exotel account SID</span>
              <input
                class="ar-field__input"
                maxlength="64"
                [value]="accountSid()"
                (input)="accountSid.set($any($event.target).value.trim())"
              />
            </label>
            <label class="wp__field">
              <span>Exotel region</span>
              <select
                class="ar-field__input"
                [value]="subdomain()"
                (change)="subdomain.set($any($event.target).value)"
              >
                <option value="api.exotel.com">Singapore (api.exotel.com)</option>
                <option value="api.in.exotel.com">Mumbai (api.in.exotel.com)</option>
              </select>
            </label>
            <label class="wp__field">
              <span>Exotel API key</span>
              <ar-password-field>
                <input
                  class="ar-field__input"
                  type="password"
                  autocomplete="off"
                  [placeholder]="keepPlaceholder()"
                  [value]="authKey()"
                  (input)="authKey.set($any($event.target).value)"
                />
              </ar-password-field>
            </label>
            <label class="wp__field">
              <span>Exotel API token</span>
              <ar-password-field>
                <input
                  class="ar-field__input"
                  type="password"
                  autocomplete="off"
                  [placeholder]="keepPlaceholder()"
                  [value]="apiToken()"
                  (input)="apiToken.set($any($event.target).value)"
                />
              </ar-password-field>
            </label>
          } @else {
            <label class="wp__field">
              <span>MSG91 auth key</span>
              <ar-password-field>
                <input
                  class="ar-field__input"
                  type="password"
                  autocomplete="off"
                  [placeholder]="keepPlaceholder()"
                  [value]="authKey()"
                  (input)="authKey.set($any($event.target).value)"
                />
              </ar-password-field>
            </label>
          }
        </div>
        <div class="wp__actions">
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy() !== null || senderProblem() !== null"
            [title]="senderProblem() ?? ''"
            (click)="saveSender()"
          >
            {{ busy() === 'sender' ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </section>

      <section class="wp__card">
        <h2 class="wp__title">SMS templates</h2>
        <p class="wp__muted">
          The DLT templates now live with the WhatsApp and email ones, under
          <a routerLink="/templates/sms">Templates → SMS</a>.
        </p>
      </section>
    </div>
  `,
})
export class ArSmsSetup implements OnInit {
  private readonly api = inject(SmsChannelService);
  private readonly toasts = inject(ToastService);

  protected readonly providers = PROVIDERS;
  protected readonly exotel = SmsProvider.Exotel;
  protected readonly msg91 = SmsProvider.Msg91;

  protected readonly channel = signal<SmsChannelDto | null>(null);
  protected readonly busy = signal<string | null>(null);

  protected readonly senderId = signal('');
  protected readonly authKey = signal('');
  protected readonly provider = signal<SmsProvider>(SmsProvider.Exotel);
  protected readonly apiToken = signal('');
  protected readonly accountSid = signal('');
  protected readonly subdomain = signal('api.exotel.com');
  protected readonly dltEntityId = signal('');

  /** The provider templates are sent through: the saved one, not the unsaved choice. */
  protected readonly savedProvider = computed(() => this.channel()?.provider ?? SmsProvider.Exotel);
  protected readonly switching = computed(
    () => !!this.channel()?.hasCredential && this.provider() !== this.savedProvider(),
  );
  /** A saved credential may be kept by leaving the field blank, unless the provider changes. */
  protected readonly keepPlaceholder = computed(() =>
    this.channel()?.hasCredential && !this.switching() ? 'Leave blank to keep the saved one' : '',
  );
  protected readonly senderProblem = computed(() => {
    if (this.senderId().trim().length < 6) return 'Enter the 6-character sender ID.';
    if (this.provider() !== SmsProvider.Exotel) return null;
    if (!this.accountSid()) return 'Enter the Exotel account SID.';
    if (!this.dltEntityId()) return 'Enter the DLT entity ID.';
    const key = this.authKey().trim();
    const token = this.apiToken().trim();
    if (!!key !== !!token) return 'Enter both the Exotel API key and the API token.';
    if (!key && (!this.channel()?.hasCredential || this.switching()))
      return 'Enter the Exotel API key and token.';
    return null;
  });

  async ngOnInit(): Promise<void> {
    try {
      const c = await firstValueFrom(this.api.getOrCreate());
      this.useChannel(c);
    } catch {
      /* the global handler already said why */
    }
  }

  private useChannel(c: SmsChannelDto): void {
    this.channel.set(c);
    this.senderId.set(c.senderId === 'PENDNG' ? '' : (c.senderId ?? ''));
    this.provider.set(c.provider ?? SmsProvider.Exotel);
    this.accountSid.set(c.exotelAccountSid ?? '');
    this.subdomain.set(c.exotelSubdomain || 'api.exotel.com');
    this.dltEntityId.set(c.dltEntityId ?? '');
  }

  protected providerLabel(p: SmsProvider): string {
    return PROVIDERS.find((x) => x.value === p)?.label ?? 'MSG91';
  }

  protected async saveSender(): Promise<void> {
    await this.run('sender', async () => {
      const exotel = this.provider() === SmsProvider.Exotel;
      this.useChannel(
        await firstValueFrom(
          this.api.setSender(
            {
              senderId: this.senderId().trim(),
              provider: this.provider(),
              authKey: this.authKey().trim() || null,
              apiToken: exotel ? this.apiToken().trim() || null : null,
              exotelAccountSid: exotel ? this.accountSid() || null : null,
              exotelSubdomain: exotel ? this.subdomain() : null,
              dltEntityId: this.dltEntityId() || null,
            },
            { skipHandleError: true },
          ),
        ),
      );
      this.authKey.set('');
      this.apiToken.set('');
      this.toasts.success(
        `SMS will be sent through ${this.providerLabel(this.provider())}.`,
        'SMS',
      );
    });
  }

  private async run(key: string, work: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(key);
    try {
      await work();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'That did not save. Try again.'), 'SMS');
    } finally {
      this.busy.set(null);
    }
  }
}
