import { readApiError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { CollectionService } from '@autoreach/api/integrations/collection.service';
import { TemplateStatus } from '@autoreach/api/messaging/template-status.enum';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { ArButton, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';

/**
 * Collection reminders' settings on their own page (/collections/settings): automatic reminders on or off, the approved WhatsApp
 * template, the credit days used when the ERP gives no due date, and the pay link (offered only once a payment gateway is connected). Saved or cancelled, it returns to
 * Collections.
 */
@Component({
  selector: 'ar-collections-settings-page',
  imports: [ArTopbar, ArButton, ArSelect, RouterLink, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      help="When payment reminders go out, how often, and the approved WhatsApp template they use."
      title="Collection reminders"
      subtitle="WhatsApp reminders for unpaid invoices"
    />
    <div class="cs ar-scroll">
      @if (!canManage()) {
        <p class="cl__err" role="alert">Your role can't change collection reminders.</p>
      } @else if (loading()) {
        <ar-state [loading]="true" />
      } @else {
        <div class="cs-grid">
          <section class="cs-card cs-card--wide">
            <h2>Automatic reminders</h2>
          <label class="cl__check" for="cl-on">
            <input
              id="cl-on"
              type="checkbox"
              [checked]="enabled()"
              (change)="enabled.set($any($event.target).checked)"
            />
            Send reminders automatically
          </label>
          </section>
          <section class="cs-card">
            <h2>WhatsApp message</h2>
          <label class="ar-field" for="cl-tpl">
            <span class="ar-field__label">Approved WhatsApp template</span>
            <select
              required
              id="cl-tpl"
              class="ar-field__input"
              [value]="templateId()"
              (change)="templateId.set($any($event.target).value)"
            >
              <option value="">Choose a template…</option>
              @for (t of templates(); track t.id) {
                <option [value]="t.id">{{ t.name }} ({{ t.lang }})</option>
              }
            </select>
          </label>
          <p class="cl__hint">
            Body values in order: customer name, invoice number, amount outstanding, due date. Add a
            URL button ending in a variable to carry the pay link.
          </p>
          </section>
          <section class="cs-card">
            <h2>Timing</h2>
          <label class="ar-field" for="cl-days">
            <span class="ar-field__label"
              >Credit days
              <span class="ar-field__opt">(used when the ERP gives no due date)</span></span
            >
            <input
              id="cl-days"
              class="ar-field__input"
              inputmode="numeric"
              [value]="creditDays()"
              (input)="creditDays.set($any($event.target).value)"
            />
          </label>
          <label class="ar-field" for="cl-verify">
            <span class="ar-field__label"
              >Days to look for a payment a customer says they made
              <span class="ar-field__opt">(AI calls; 1 to 14)</span></span
            >
            <input
              id="cl-verify"
              class="ar-field__input"
              inputmode="numeric"
              [value]="verifyDays()"
              (input)="verifyDays.set($any($event.target).value)"
            />
          </label>
          </section>
          <section class="cs-card cs-card--wide">
            <h2>Online payment</h2>
          @if (gateway(); as g) {
            <label class="cl__check" for="cl-pay">
              <input
                id="cl-pay"
                type="checkbox"
                [checked]="payLink()"
                (change)="payLink.set($any($event.target).checked)"
              />
              Include a pay link for the amount outstanding
            </label>
            <p class="cl__hint">
              Customers pay through your <span translate="no">{{ g }}</span> account.
            </p>
          } @else {
            <label class="cl__check cl__check--off" for="cl-pay">
              <input id="cl-pay" type="checkbox" disabled [checked]="false" />
              Include a pay link for the amount outstanding
            </label>
            <p class="cl__hint">
              No payment gateway is connected, so reminders go without a pay link.
              @if (canSetUpGateway()) {
                <a routerLink="/settings/payments">Connect one in Payments</a>.
              } @else {
                Ask an admin to connect one in Settings › Payments.
              }
            </p>
          }
          </section>
        </div>
        <footer class="cs-actions">
          @if (settingsError(); as e) {
            <p class="cl__err" role="alert">{{ e }}</p>
          }
            <button ar-button type="button" variant="ghost" (click)="back()">Cancel</button>
            <button
              ar-button
              type="button"
              variant="primary"
              [disabled]="busy() === 'settings'"
              (click)="saveSettings()"
            >
              {{ busy() === 'settings' ? 'Saving…' : 'Save' }}
            </button>
        </footer>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
    }
    .cs {
      flex: 1;
      min-height: 0;
      padding: clamp(10px, 2vw, 24px);
    }
    .cs-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .cs-card,
    .cs-actions {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: 14px;
    }
    .cs-card {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
      padding: clamp(14px, 2vw, 22px);
    }
    .cs-card--wide {
      grid-column: 1 / -1;
    }
    .cs-card h2 {
      margin: 0;
      font: 700 1.05rem var(--ar-font-sans);
    }
    .cs-card .ar-field__input {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }
    .cs-card .ar-field__label {
      color: var(--ar-ink-900);
      font-weight: 600;
    }
    .cs-actions {
      position: sticky;
      bottom: 0;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: center;
      gap: 10px;
      margin-top: 16px;
      padding: 12px 16px;
    }
    .cs-actions .cl__err {
      flex: 1 1 240px;
    }
    .cl__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
      max-width: 75ch;
    }
    .cl__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .cl__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .cl__check--off {
      color: var(--ar-ink-500);
    }
    .cl__hint a {
      color: var(--ar-blue-600);
    }
    @include bp.tablet {
      .cs-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @include bp.phone {
      .cs-grid {
        grid-template-columns: minmax(0, 1fr);
      }
      .cs-actions button {
        flex: 1;
        min-height: 44px;
        justify-content: center;
      }
    }
  `,
})
export class ArCollectionsSettingsPage {
  private readonly api = inject(CollectionService);
  private readonly templatesApi = inject(TemplateService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly origin = inject(CockpitOriginService);
  protected readonly canManage = grantedPolicy(
    'AutoReach.Collections.Manage',
    inject(PermissionService),
  );
  protected readonly canSetUpGateway = grantedPolicy(
    'AutoReach.Payments.ManageGateway',
    inject(PermissionService),
  );

  protected readonly loading = signal(true);
  protected readonly busy = signal<string | null>(null);
  protected readonly enabled = signal(false);
  protected readonly templateId = signal('');
  protected readonly creditDays = signal('30');
  protected readonly verifyDays = signal('3');
  protected readonly payLink = signal(true);
  /** The gateway pay links go through; null when none is connected (the box is then off and locked). */
  protected readonly gateway = signal<string | null>(null);
  protected readonly templates = signal<{ id: string; name: string; lang: string }[]>([]);
  protected readonly settingsError = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [s, list] = await Promise.all([
        firstValueFrom(this.api.getSettings()),
        firstValueFrom(
          this.templatesApi.getList({ status: TemplateStatus.Approved, maxResultCount: 200 }),
        ),
      ]);
      this.enabled.set(s.enabled);
      this.templateId.set(s.templateId ?? '');
      this.creditDays.set(String(s.creditDays));
      this.verifyDays.set(String(s.claimVerifyDays ?? 3));
      this.payLink.set(s.includePayLink);
      this.gateway.set(s.payLinkGateway ?? null);
      this.templates.set(
        (list.items ?? []).map((t) => ({
          id: t.id!,
          name: t.name ?? 'Template',
          lang: t.languageCode ?? '',
        })),
      );
    } catch (e: unknown) {
      this.settingsError.set(this.problem(e, 'Could not load the settings.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async saveSettings(): Promise<void> {
    const days = Number(this.creditDays().trim());
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      this.settingsError.set('Credit days must be a whole number from 0 to 365.');
      return;
    }
    const verify = Number(this.verifyDays().trim());
    if (!Number.isInteger(verify) || verify < 1 || verify > 14) {
      this.settingsError.set('Days to look for a payment must be a whole number from 1 to 14.');
      return;
    }
    if (this.enabled() && !this.templateId()) {
      this.settingsError.set('Choose an approved template before switching reminders on.');
      return;
    }
    this.busy.set('settings');
    this.settingsError.set(null);
    try {
      await firstValueFrom(
        this.api.updateSettings({
          enabled: this.enabled(),
          templateId: this.templateId() || null,
          creditDays: days,
          claimVerifyDays: verify,
          includePayLink: this.payLink(),
        }),
      );
      this.toasts.success(
        this.enabled()
          ? 'Reminders are on. The next pass runs within 6 hours.'
          : 'Settings saved. Reminders are off.',
      );
      this.back();
    } catch (e: unknown) {
      this.settingsError.set(this.problem(e, 'The settings could not be saved.'));
    } finally {
      this.busy.set(null);
    }
  }

  protected back(): void {
    void this.router.navigateByUrl(this.origin.returnUrl('/collections'));
  }

  private problem(e: unknown, fallback: string): string {
    return readApiError(e, fallback);
  }
}
