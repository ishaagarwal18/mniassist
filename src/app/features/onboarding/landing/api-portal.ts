import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { firstValueFrom } from 'rxjs';

import { loadRazorpay, razorpayOptions } from '@autoreach/core/services/platform-checkout';
import { inr } from '@autoreach/core/util/format';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import {
  ApiCustomerPortalService,
  PortalCreatedKey,
  PortalCreatedWebhook,
  PortalOverview,
} from '@autoreach/api/registration';
import { ArButton } from '@autoreach/ui/button';
import { ArChip } from '@autoreach/ui/chip';
import { ArAuthShell } from '../../platform/account/auth-shell';

const SESSION_KEY = 'ar-api-portal-session';

/**
 * The customer's own page for an API-only account: sign in by an emailed code, then see the account's numbers, wallet, usage, keys and
 * webhooks, and make or revoke keys. It never uses the AutoReach app's sign-in, and the key the customer's application holds is never
 * typed here.
 */
@Component({
  selector: 'ar-api-portal',
  imports: [ArButton, ArChip, ArAuthShell, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './api-portal.scss',
  template: `
    @if (overview(); as o) {
      <main class="ap__page">
        <header class="ap__head">
          <div>
            <h1 class="ap__title" translate="no">{{ o.businessName }}</h1>
            <ar-chip
              [tone]="
                o.status === 'active' ? 'good' : o.status === 'suspended' ? 'amber' : 'neutral'
              "
              >{{ statusLabel(o.status) }}</ar-chip
            >
          </div>
          <button ar-button type="button" variant="ghost" (click)="signOut()">Sign out</button>
        </header>

        @if (o.statusMessage) {
          <p class="ap__copy" role="status">{{ o.statusMessage }}</p>
        }

        @if (newSecret(); as hook) {
          <div class="ap__notice" role="alert">
            <h2 class="ap__card-title">Copy this signing secret now</h2>
            <p class="ap__muted">
              It is shown once and cannot be read again. Use it to check the signature on each
              webhook call.
            </p>
            <p class="ap__secret" translate="no">{{ hook.signingSecret }}</p>
            <div class="ap__row">
              <button ar-button type="button" variant="primary" (click)="copySecret(hook)">
                Copy secret
              </button>
              <button ar-button type="button" variant="ghost" (click)="newSecret.set(null)">
                I have copied it
              </button>
            </div>
          </div>
        }

        @if (newKey(); as key) {
          <div class="ap__notice" role="alert">
            <h2 class="ap__card-title">Copy this key now</h2>
            <p class="ap__muted">
              It is shown once and cannot be read again. Store it in your application's secret
              store, never in code or chat.
            </p>
            <p class="ap__secret" translate="no">{{ key.secret }}</p>
            <div class="ap__row">
              <button ar-button type="button" variant="primary" (click)="copy(key)">
                Copy key
              </button>
              <button ar-button type="button" variant="ghost" (click)="newKey.set(null)">
                I have copied it
              </button>
            </div>
          </div>
        }

        <div class="ap__grid">
          <section class="ap__card" aria-label="Wallet">
            <h2 class="ap__card-title">Wallet</h2>
            <span class="ap__big">{{ money(o.wallet.balanceInPaise) }}</span>
            <p class="ap__muted">
              Messages are paid from this balance. Add funds here by card, UPI or net banking
              (Razorpay), or use the top-up call of the API.
            </p>
            <form class="ap__row" (submit)="topUp($event)">
              <label>
                Amount to add (₹)
                <input
                  class="ar-field__input"
                  type="number"
                  min="100"
                  max="1000000"
                  step="1"
                  [value]="topUpAmount()"
                  (input)="topUpAmount.set(value($event))"
                />
              </label>
              <button
                ar-button
                type="submit"
                variant="primary"
                [disabled]="busy() || !topUpPaise()"
              >
                Add money
              </button>
            </form>
            @if (o.wallet.transactions.length) {
              <table class="ap__table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of o.wallet.transactions; track t.occurredAtUtc + t.type) {
                    <tr>
                      <td>{{ t.occurredAtUtc | date: 'd MMM y' }}</td>
                      <td translate="no">{{ t.type }}</td>
                      <td>{{ money(t.amountInPaise) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </section>

          <section class="ap__card" aria-label="Usage this month">
            <h2 class="ap__card-title">This month</h2>
            <span class="ap__big">{{ o.usage.billableMessages }} billable messages</span>
            <p class="ap__muted">
              {{ money(o.usage.totalBilledInPaise) }} billed so far this month.
            </p>
            @if (o.usage.categories.length) {
              <table class="ap__table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Messages</th>
                    <th>Billed</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of o.usage.categories; track c.category) {
                    <tr>
                      <td translate="no">{{ c.category }}</td>
                      <td>{{ c.messages }}</td>
                      <td>{{ money(c.billedInPaise) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </section>
        </div>

        <section class="ap__card" aria-label="Numbers">
          <h2 class="ap__card-title">Numbers</h2>
          @if (o.numbers.length) {
            <table class="ap__table">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Name</th>
                  <th>Quality</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                @for (n of o.numbers; track n.displayPhoneNumber) {
                  <tr>
                    <td translate="no">{{ n.displayPhoneNumber }}</td>
                    <td translate="no">{{ n.verifiedName }}</td>
                    <td translate="no">{{ n.quality }}</td>
                    <td translate="no">{{ n.state }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="ap__muted">
              No number is connected yet. Your account contact will connect it.
            </p>
          }
        </section>

        <section class="ap__card" aria-label="API keys">
          <h2 class="ap__card-title">API keys</h2>
          @if (o.keys.length) {
            <table class="ap__table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key</th>
                  <th>Last used</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (k of o.keys; track k.id) {
                  <tr>
                    <td translate="no">{{ k.name }}</td>
                    <td translate="no">{{ k.prefix }}…</td>
                    <td>
                      @if (k.revokedAtUtc) {
                        <span>Revoked</span>
                      } @else if (k.lastUsedAtUtc) {
                        <span translate="no">{{ k.lastUsedAtUtc | date: 'd MMM y, HH:mm' }}</span>
                      } @else {
                        <span>Never used</span>
                      }
                    </td>
                    <td>
                      @if (!k.revokedAtUtc) {
                        <button
                          ar-button
                          type="button"
                          variant="ghost"
                          [disabled]="busy()"
                          (click)="revoke(k.id, k.name)"
                        >
                          Revoke
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
          @if (o.canManageKeys) {
            <form class="ap__row" (submit)="createKey($event)">
              <label>
                New key name
                <input
                  class="ar-field__input"
                  maxlength="128"
                  [value]="keyName()"
                  (input)="keyName.set(value($event))"
                />
              </label>
              <button
                ar-button
                type="submit"
                variant="primary"
                [disabled]="busy() || keyName().trim().length < 2"
              >
                Make a key
              </button>
            </form>
          } @else {
            <p class="ap__muted">Keys cannot be made while the account is suspended.</p>
          }
        </section>

        <section class="ap__card" aria-label="Webhooks">
          <h2 class="ap__card-title">Webhooks</h2>
          @if (o.webhooks.length) {
            <table class="ap__table">
              <thead>
                <tr>
                  <th>Address</th>
                  <th>Events</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (w of o.webhooks; track w.id) {
                  <tr>
                    <td translate="no">{{ w.url }}</td>
                    <td translate="no">{{ w.events.join(', ') }}</td>
                    <td>{{ w.isEnabled ? 'On' : 'Off' }}</td>
                    <td>
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="toggleWebhook(w.id, !w.isEnabled)"
                      >
                        {{ w.isEnabled ? 'Turn off' : 'Turn on' }}
                      </button>
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="deleteWebhook(w.id, w.url)"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="ap__muted">
              No webhook is registered. Register one with the API to receive replies and delivery
              updates.
            </p>
          }
          @if (o.canManageKeys) {
            <form class="ap__row" (submit)="addWebhook($event)">
              <label>
                Address (https)
                <input
                  class="ar-field__input"
                  type="url"
                  maxlength="512"
                  placeholder="https://example.com/whatsapp"
                  [value]="hookUrl()"
                  (input)="hookUrl.set(value($event))"
                />
              </label>
              @for (e of hookEvents; track e.value) {
                <label>
                  <input
                    type="checkbox"
                    [checked]="hookPicked().includes(e.value)"
                    (change)="pickEvent(e.value)"
                  />
                  {{ e.label }}
                </label>
              }
              <button
                ar-button
                type="submit"
                variant="primary"
                [disabled]="busy() || !hookUrl().startsWith('https://') || !hookPicked().length"
              >
                Add webhook
              </button>
            </form>
          }
        </section>

        <section class="ap__card" aria-label="Invoices">
          <h2 class="ap__card-title">Invoices</h2>
          @if (o.invoices.length) {
            <table class="ap__table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Total</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (i of o.invoices; track i.id) {
                  <tr>
                    <td translate="no">{{ i.number }}</td>
                    <td>{{ i.issuedAtUtc | date: 'd MMM y' }}</td>
                    <td>{{ i.dueAtUtc | date: 'd MMM y' }}</td>
                    <td translate="no">{{ money(i.totalInPaise) }}</td>
                    <td>{{ invoiceState(i.state) }}</td>
                    <td>
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="downloadInvoice(i.id, i.number)"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="ap__muted">No invoice has been issued yet.</p>
          }
        </section>
      </main>
    } @else {
      <ar-auth-shell>
        <h1 class="ap__title">API portal</h1>
        @if (error(); as message) {
          <p class="ap__error" role="alert">{{ message }}</p>
        }
        @if (step() === 'email') {
          <p class="ap__copy">
            See your numbers, wallet, usage and keys. We email a sign-in code to the contact address
            on your account.
          </p>
          <form class="ap__form" (submit)="askForCode($event)">
            <label>
              Contact email
              <input
                class="ar-field__input"
                type="email"
                required
                maxlength="256"
                autocomplete="email"
                [value]="email()"
                (input)="email.set(value($event))"
              />
            </label>
            <button
              ar-button
              type="submit"
              variant="primary"
              [disabled]="busy() || !email().trim()"
            >
              Email me a code
            </button>
          </form>
        } @else {
          <p class="ap__copy">
            If that address belongs to an account, a six-digit code is on its way. It works once and
            expires in ten minutes.
          </p>
          <form class="ap__form" (submit)="verify($event)">
            <label>
              Six-digit code
              <input
                class="ar-field__input ap__code"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="6"
                [value]="code()"
                (input)="code.set(value($event))"
              />
            </label>
            <button
              ar-button
              type="submit"
              variant="primary"
              [disabled]="busy() || code().length !== 6"
            >
              Sign in
            </button>
            <button ar-button type="button" variant="ghost" (click)="back()">
              Use a different email
            </button>
          </form>
        }
      </ar-auth-shell>
    }
  `,
})
export class ArApiPortal implements OnInit {
  private readonly api = inject(ApiCustomerPortalService);
  private readonly toasts = inject(ToastService);

  protected readonly step = signal<'email' | 'code'>('email');
  protected readonly email = signal('');
  protected readonly code = signal('');
  protected readonly keyName = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly overview = signal<PortalOverview | null>(null);
  protected readonly newKey = signal<PortalCreatedKey | null>(null);
  protected readonly newSecret = signal<PortalCreatedWebhook | null>(null);
  protected readonly topUpAmount = signal('1000');
  /** The amount in paise, or 0 when it is not a whole number of rupees between ₹100 and ₹10,00,000 (the API's limits). */
  protected readonly topUpPaise = computed(() => {
    const rupees = Number(this.topUpAmount());
    return Number.isInteger(rupees) && rupees >= 100 && rupees <= 1_000_000 ? rupees * 100 : 0;
  });
  protected readonly hookUrl = signal('');
  protected readonly hookPicked = signal<string[]>(['InboundMessage', 'MessageStatusChanged']);
  protected readonly hookEvents = [
    { value: 'InboundMessage', label: 'Replies from your customers' },
    { value: 'MessageStatusChanged', label: 'Delivery and read updates' },
    { value: 'ContactOptedOut', label: 'A contact opted out' },
  ];

  private token: string | null = null;

  ngOnInit(): void {
    const saved = this.read();
    if (saved) {
      this.token = saved;
      void this.load();
    }
  }

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected money(paise: number): string {
    return inr(paise);
  }

  protected invoiceState(state: string): string {
    return state === 'paid' ? 'Paid' : state === 'credited' ? 'Credit note' : 'Payment due';
  }

  protected async downloadInvoice(id: string, number: string): Promise<void> {
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    try {
      const blob = await firstValueFrom(this.api.downloadInvoice(this.token, id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${number.replace(/\//g, '-')}.${blob.type.includes('html') ? 'html' : 'pdf'}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The invoice could not be downloaded.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected statusLabel(status: string): string {
    return status === 'active' ? 'Active' : status === 'suspended' ? 'Suspended' : 'Being set up';
  }

  protected async askForCode(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.requestCode(this.email().trim()));
      this.step.set('code'); // the same screen whether or not the address has an account
    } catch (e) {
      this.error.set(readApiError(e, 'The code could not be requested. Try again in a moment.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async verify(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const session = await firstValueFrom(
        this.api.signIn(this.email().trim(), this.code().trim()),
      );
      this.token = session.token;
      this.write(session.token);
      this.code.set('');
      await this.load();
    } catch (e) {
      this.error.set(readApiError(e, 'That code could not be used. Ask for a new one.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected back(): void {
    this.step.set('email');
    this.code.set('');
    this.error.set(null);
  }

  private async load(): Promise<void> {
    if (!this.token) return;
    try {
      this.overview.set(await firstValueFrom(this.api.getOverview(this.token)));
    } catch (e) {
      // The session ended (it expires, or the account was closed): back to sign-in, saying so.
      this.end();
      this.error.set(readApiError(e, 'Your session has ended. Sign in again.'));
    }
  }

  protected async createKey(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    try {
      this.newKey.set(await firstValueFrom(this.api.createKey(this.token, this.keyName().trim())));
      this.keyName.set('');
      await this.load();
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The key could not be made.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected async topUp(event: Event): Promise<void> {
    event.preventDefault();
    const token = this.token;
    const amount = this.topUpPaise();
    if (!token || !amount || this.busy()) return;
    this.busy.set(true);
    try {
      const start = await firstValueFrom(this.api.startTopUp(token, amount));
      if (!start.razorpay) throw new Error('Card payment is not available right now.');
      const Razorpay = await loadRazorpay();
      const outcome = await new Promise<'paid' | 'failed' | 'dismissed'>((resolve) => {
        let settled = false;
        const done = (o: 'paid' | 'failed' | 'dismissed') => {
          if (!settled) {
            settled = true;
            resolve(o);
          }
        };
        const instance = new Razorpay(
          razorpayOptions(
            start,
            async (r) => {
              try {
                await firstValueFrom(
                  this.api.completeTopUp(token, {
                    checkoutId: start.checkoutId,
                    razorpayPaymentId: r.razorpay_payment_id,
                    razorpayOrderId: r.razorpay_order_id,
                    razorpaySignature: r.razorpay_signature,
                  }),
                );
                done('paid');
              } catch {
                done('failed');
              }
            },
            () => done('dismissed'),
          ),
        );
        instance.on('payment.failed', () => done('failed'));
        instance.open();
      });
      if (outcome === 'paid') {
        await this.load();
        this.toasts.success('Payment received. Your wallet has been topped up.', 'API portal');
      } else if (outcome === 'failed') {
        this.toasts.warning(
          'The payment did not go through, or could not be confirmed. If money left your account it will be credited shortly; check the balance before paying again.',
          'API portal',
        );
      }
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The top-up could not be started.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected pickEvent(value: string): void {
    this.hookPicked.update((l) =>
      l.includes(value) ? l.filter((x) => x !== value) : [...l, value],
    );
  }

  protected async addWebhook(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    try {
      this.newSecret.set(
        await firstValueFrom(
          this.api.createWebhook(this.token, {
            url: this.hookUrl().trim(),
            events: this.hookPicked(),
          }),
        ),
      );
      this.hookUrl.set('');
      await this.load();
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The webhook could not be added.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggleWebhook(id: string, enabled: boolean): Promise<void> {
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.setWebhookEnabled(this.token, id, enabled));
      await this.load();
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The webhook could not be changed.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected async deleteWebhook(id: string, url: string): Promise<void> {
    if (!this.token || this.busy()) return;
    if (!window.confirm(`Delete the webhook for ${url}? Nothing more is sent to it.`)) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.deleteWebhook(this.token, id));
      await this.load();
      this.toasts.success('Webhook deleted.', 'API portal');
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The webhook could not be deleted.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected async copySecret(hook: PortalCreatedWebhook): Promise<void> {
    try {
      await navigator.clipboard.writeText(hook.signingSecret);
      this.toasts.success('Secret copied.', 'API portal');
    } catch {
      this.toasts.warning(
        'The secret could not be copied. Select it and copy it by hand.',
        'API portal',
      );
    }
  }

  protected async revoke(id: string, name: string): Promise<void> {
    if (!this.token || this.busy()) return;
    if (!window.confirm(`Revoke the key “${name}”? Anything still using it stops working at once.`))
      return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.revokeKey(this.token, id));
      await this.load();
      this.toasts.success('Key revoked.', 'API portal');
    } catch (e) {
      this.toasts.warning(readApiError(e, 'The key could not be revoked.'), 'API portal');
    } finally {
      this.busy.set(false);
    }
  }

  protected async signOut(): Promise<void> {
    const token = this.token;
    this.end();
    if (token) {
      try {
        await firstValueFrom(this.api.signOut(token));
      } catch {
        // The session is already gone here; the server's copy expires by itself.
      }
    }
  }

  protected async copy(key: PortalCreatedKey): Promise<void> {
    try {
      await navigator.clipboard.writeText(key.secret);
      this.toasts.success('Key copied.', 'API portal');
    } catch {
      this.toasts.warning(
        'The key could not be copied. Select it and copy it by hand.',
        'API portal',
      );
    }
  }

  private end(): void {
    this.token = null;
    this.overview.set(null);
    this.newKey.set(null);
    this.newSecret.set(null);
    this.step.set('email');
    this.clear();
  }

  // The session lives for the tab only: closing the browser signs the customer out.
  private read(): string | null {
    try {
      return sessionStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  }

  private write(token: string): void {
    try {
      sessionStorage.setItem(SESSION_KEY, token);
    } catch {
      // Private mode: the session still works until the page is closed.
    }
  }

  private clear(): void {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Nothing was stored.
    }
  }
}
