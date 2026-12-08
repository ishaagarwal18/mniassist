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
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  ApiCustomerAdminService,
  ApiCustomerKey,
  ApiCustomerReadiness,
  ApiCustomerRequest,
  ApiCustomerRequestStatus,
  ApiCustomerStatusChange,
  CreatedApiKey,
} from '@autoreach/api/registration';
import { ArButton, ArChip, ArState } from '@autoreach/ui';
import type { ChipTone } from '@autoreach/ui/chip';

const ATTENTION_LABEL: Record<NonNullable<ApiCustomerRequest['attention']>, string> = {
  unreviewed: 'Waiting for review',
  wallet_low: 'Wallet low',
  wallet_grace: 'Wallet on grace',
  wallet_empty: 'Wallet empty',
};

const STATUS_LABEL: Record<ApiCustomerRequestStatus, string> = {
  [ApiCustomerRequestStatus.Received]: 'Received',
  [ApiCustomerRequestStatus.Reviewing]: 'Reviewing',
  [ApiCustomerRequestStatus.AwaitingNumber]: 'Awaiting number',
  [ApiCustomerRequestStatus.MigrationPlanned]: 'Migration planned',
  [ApiCustomerRequestStatus.NumberVerifying]: 'Verifying number',
  [ApiCustomerRequestStatus.BillingSetup]: 'Billing setup',
  [ApiCustomerRequestStatus.Active]: 'Active',
  [ApiCustomerRequestStatus.Suspended]: 'Suspended',
  [ApiCustomerRequestStatus.Closed]: 'Closed',
  [ApiCustomerRequestStatus.Declined]: 'Declined',
};

/**
 * Platform › API customers. The operator's view of a customer who uses only the API: review the request, make the workspace behind
 * it, issue the key, confirm billing, activate, and suspend or close. Nothing here lets a customer send until Activate, and
 * Activate refuses until every condition in the checklist is met.
 */
@Component({
  selector: 'ar-api-customers',
  imports: [ArTopbar, ArButton, ArChip, ArState, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './api-customers.scss',
  template: `
    <ar-topbar
      title="API customers"
      subtitle="Customers who use only the API: review, provision, activate"
      help="Review a request, make the workspace behind it, connect its number in that workspace, confirm billing, issue the key, then activate. A key cannot send until the customer is active."
    />
    <div class="ac ar-scroll">
      <section class="ac__list" aria-label="API customer requests">
        <ar-state
          [loading]="loading() && !requests().length"
          [error]="loadError()"
          what="API customer requests"
          (retry)="load()"
        />
        @for (r of requests(); track r.id) {
          <button
            type="button"
            class="ac__row"
            [class.ac__row--on]="selected()?.id === r.id"
            (click)="select(r)"
          >
            <span class="ac__name" translate="no">{{ r.businessName }}</span>
            <span class="ac__muted" translate="no">{{ r.contactName }} · {{ r.email }}</span>
            <span>
              <ar-chip [tone]="tone(r.status)">{{ label(r.status) }}</ar-chip>
              @if (r.attention) {
                <ar-chip [tone]="r.attention === 'wallet_empty' ? 'bad' : 'amber'">{{
                  attentionLabel(r.attention)
                }}</ar-chip>
              }
            </span>
          </button>
        }
        @if (!requests().length && !loading() && !loadError()) {
          <p class="ac__muted">No API customer requests yet.</p>
        }
      </section>

      @if (selected(); as c) {
        <section class="ac__panel" aria-label="Selected customer">
          @if (newKey(); as key) {
            <div class="ac__key" role="alert">
              <h2 class="ac__title">Copy this key now</h2>
              <p class="ac__muted">
                It is shown once and cannot be read again. Give it to the customer through a secure
                channel, never by plain email or chat.
              </p>
              <p class="ac__secret" translate="no">{{ key.secret }}</p>
              <div class="ac__actions">
                <button ar-button type="button" variant="primary" (click)="copyKey(key)">
                  Copy key
                </button>
                <button ar-button type="button" variant="ghost" (click)="newKey.set(null)">
                  I have copied it
                </button>
              </div>
            </div>
          }

          <div class="ac__card">
            <h2 class="ac__title" translate="no">{{ c.businessName }}</h2>
            <dl class="ac__facts">
              <dt>Status</dt>
              <dd>
                <ar-chip [tone]="tone(c.status)">{{ label(c.status) }}</ar-chip>
              </dd>
              <dt>Contact</dt>
              <dd translate="no">{{ c.contactName }} · {{ c.email }} · {{ c.countryCode }}</dd>
              <dt>Use case</dt>
              <dd translate="no">{{ c.useCase }}</dd>
              <dt>Expected volume</dt>
              <dd translate="no">{{ c.expectedMonthlyVolume }} a month</dd>
              @if (c.existingProviderName) {
                <dt>Current provider</dt>
                <dd translate="no">{{ c.existingProviderName }}</dd>
              }
              @if (c.phoneNumber) {
                <dt>Number</dt>
                <dd translate="no">{{ c.phoneNumber }}</dd>
              }
              @if (c.workspaceId) {
                <dt>Workspace</dt>
                <dd translate="no">{{ c.workspaceId }}</dd>
              }
              @if (c.operatorNote) {
                <dt>Note</dt>
                <dd translate="no">{{ c.operatorNote }}</dd>
              }
            </dl>
          </div>

          @if (readiness(); as ready) {
            <div class="ac__card">
              <h2 class="ac__title">Ready to send?</h2>
              <ul class="ac__checks">
                @for (item of ready.items; track item.key) {
                  <li [class]="item.met ? 'ac__check--met' : 'ac__check--open'">
                    <span aria-hidden="true">{{ item.met ? '✓' : '○' }}</span>
                    <span>{{ item.label }}</span>
                    @if (item.detail) {
                      <span class="ac__muted" translate="no"> — {{ item.detail }}</span>
                    }
                  </li>
                }
              </ul>
            </div>
          }

          <div class="ac__actions">
            @if (can('review')) {
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="approve()"
              >
                Approve for provisioning
              </button>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="decline()"
              >
                Decline
              </button>
            }
            @if (can('provision')) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="provision()"
              >
                Provision workspace
              </button>
            }
            @if (can('billing')) {
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="confirmBilling()"
              >
                Confirm billing
              </button>
            }
            @if (can('key')) {
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="issueKey()"
              >
                Issue API key
              </button>
            }
            @if (can('activate')) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy() || !readiness()?.canActivate"
                (click)="activate()"
              >
                Activate
              </button>
            }
            @if (can('suspend')) {
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="suspend()"
              >
                Suspend
              </button>
            }
            @if (can('reactivate')) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="reactivate()"
              >
                Reactivate
              </button>
            }
            @if (can('close')) {
              <button ar-button type="button" variant="ghost" [disabled]="busy()" (click)="close()">
                Close account
              </button>
            }
          </div>

          @if (keys().length) {
            <div class="ac__card">
              <h2 class="ac__title">API keys</h2>
              <ul class="ac__history">
                @for (k of keys(); track k.id) {
                  <li translate="no">
                    {{ k.name }} · {{ k.prefix }}… ·
                    {{
                      k.revokedAtUtc
                        ? 'revoked'
                        : k.lastUsedAtUtc
                          ? 'last used ' + (k.lastUsedAtUtc | date: 'd MMM y, HH:mm')
                          : 'never used'
                    }}
                    @if (!k.revokedAtUtc) {
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="revokeKey(k)"
                      >
                        Revoke key
                      </button>
                    }
                  </li>
                }
              </ul>
            </div>
          }

          @if (history().length) {
            <div class="ac__card">
              <h2 class="ac__title">History</h2>
              <ul class="ac__history">
                @for (h of history(); track h.atUtc + h.action) {
                  <li translate="no">
                    {{ h.atUtc | date: 'd MMM y, HH:mm' }} · {{ h.action }} · {{ label(h.from) }} →
                    {{ label(h.to) }}{{ h.byUser ? ' · ' + h.byUser : ''
                    }}{{ h.reason ? ' · ' + h.reason : '' }}
                  </li>
                }
              </ul>
            </div>
          }
        </section>
      } @else {
        <p class="ac__muted">Choose a customer to see where they are and what comes next.</p>
      }
    </div>
  `,
})
export class ArApiCustomers implements OnInit {
  private readonly api = inject(ApiCustomerAdminService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);

  protected readonly requests = signal<ApiCustomerRequest[]>([]);
  protected readonly selected = signal<ApiCustomerRequest | null>(null);
  protected readonly readiness = signal<ApiCustomerReadiness | null>(null);
  protected readonly history = signal<ApiCustomerStatusChange[]>([]);
  protected readonly keys = signal<ApiCustomerKey[]>([]);
  protected readonly newKey = signal<CreatedApiKey | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly busy = signal(false);

  /** Actions that make sense for where the selected customer is. */
  private readonly allowed = computed(() => {
    const c = this.selected();
    const s = c?.status;
    const set = new Set<string>();
    if (!c || s === undefined) return set;
    const open = ![
      ApiCustomerRequestStatus.Closed,
      ApiCustomerRequestStatus.Declined,
      ApiCustomerRequestStatus.Received,
    ].includes(s);
    if (s === ApiCustomerRequestStatus.Received || s === ApiCustomerRequestStatus.Reviewing)
      set.add('review');
    if (open && !c.workspaceId) set.add('provision');
    if (open && c.workspaceId && !c.billingConfirmedAtUtc) set.add('billing');
    if (open && c.workspaceId) set.add('key');
    if (
      c.workspaceId &&
      [
        ApiCustomerRequestStatus.AwaitingNumber,
        ApiCustomerRequestStatus.MigrationPlanned,
        ApiCustomerRequestStatus.NumberVerifying,
        ApiCustomerRequestStatus.BillingSetup,
      ].includes(s)
    )
      set.add('activate');
    if (s === ApiCustomerRequestStatus.Active) set.add('suspend');
    if (s === ApiCustomerRequestStatus.Suspended) set.add('reactivate');
    if (open) set.add('close');
    return set;
  });

  ngOnInit(): void {
    void this.load();
  }

  protected can(action: string): boolean {
    return this.allowed().has(action);
  }

  protected label(status: ApiCustomerRequestStatus): string {
    return STATUS_LABEL[status] ?? 'Unknown';
  }

  protected attentionLabel(code: NonNullable<ApiCustomerRequest['attention']>): string {
    return ATTENTION_LABEL[code];
  }

  protected tone(status: ApiCustomerRequestStatus): ChipTone {
    switch (status) {
      case ApiCustomerRequestStatus.Active:
        return 'good';
      case ApiCustomerRequestStatus.Suspended:
        return 'amber';
      case ApiCustomerRequestStatus.Closed:
      case ApiCustomerRequestStatus.Declined:
        return 'bad';
      default:
        return 'neutral';
    }
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(false);
    try {
      const list = await firstValueFrom(this.api.getList());
      this.requests.set(list.items ?? []);
      const current = this.selected();
      if (current) {
        const fresh = (list.items ?? []).find((r) => r.id === current.id) ?? null;
        this.selected.set(fresh);
      }
    } catch {
      this.loadError.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected select(request: ApiCustomerRequest): void {
    this.selected.set(request);
    this.newKey.set(null);
    void this.refreshDetail(request.id);
  }

  private async refreshDetail(id: string): Promise<void> {
    try {
      const [readiness, history, keys] = await Promise.all([
        firstValueFrom(this.api.getReadiness(id)),
        firstValueFrom(this.api.getHistory(id)),
        firstValueFrom(this.api.getKeys(id)),
      ]);
      if (this.selected()?.id !== id) return; // another customer was chosen meanwhile
      this.readiness.set(readiness);
      this.history.set(history);
      this.keys.set(keys);
    } catch (e) {
      this.toasts.warning(
        readApiError(e, 'The customer’s details could not be loaded.'),
        'API customers',
      );
    }
  }

  /** Runs one operator step, then shows where the customer is now. Refusals are shown in the server's own words. */
  private async run(step: () => Promise<ApiCustomerRequest | void>, done: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const updated = await step();
      await this.load();
      if (updated) this.selected.set(updated);
      const id = this.selected()?.id;
      if (id) await this.refreshDetail(id);
      this.toasts.success(done, 'API customers');
    } catch (e) {
      this.toasts.warning(readApiError(e, 'That step could not be completed.'), 'API customers');
    } finally {
      this.busy.set(false);
    }
  }

  protected approve(): Promise<void> {
    const c = this.selected()!;
    return this.run(
      () => firstValueFrom(this.api.review(c.id, { status: ApiCustomerRequestStatus.Reviewing })),
      'Approved for provisioning.',
    );
  }

  protected async decline(): Promise<void> {
    const c = this.selected()!;
    const answer = await this.dialogs.prompt({
      title: 'Decline this request?',
      fields: [
        {
          key: 'note',
          label: 'Reason (kept on the record)',
          required: true,
          multiline: true,
          maxLength: 1000,
        },
      ],
      confirmText: 'Decline',
    });
    if (!answer) return;
    await this.run(
      () =>
        firstValueFrom(
          this.api.review(c.id, {
            status: ApiCustomerRequestStatus.Declined,
            note: answer['note'],
          }),
        ),
      'Request declined.',
    );
  }

  protected async provision(): Promise<void> {
    const c = this.selected()!;
    if (
      !(await this.dialogs.confirm({
        title: 'Provision a workspace?',
        message:
          'This makes the workspace behind the customer: the public API only, no monthly fee, and no one signs in. You connect their number inside it next.',
        confirmText: 'Provision',
        tone: 'primary',
      }))
    )
      return;
    await this.run(
      () => firstValueFrom(this.api.provisionWorkspace(c.id)),
      'Workspace provisioned.',
    );
  }

  protected async confirmBilling(): Promise<void> {
    const c = this.selected()!;
    if (
      !(await this.dialogs.confirm({
        title: 'Confirm billing?',
        message:
          'Confirm only when the package, rates, tax treatment and wallet top-up are agreed with the customer.',
        confirmText: 'Confirm billing',
        tone: 'primary',
      }))
    )
      return;
    await this.run(() => firstValueFrom(this.api.confirmBilling(c.id)), 'Billing confirmed.');
  }

  protected async issueKey(): Promise<void> {
    const c = this.selected()!;
    const answer = await this.dialogs.prompt({
      title: 'Issue an API key',
      message: 'The key is shown once. It cannot send until the customer is activated.',
      fields: [
        { key: 'name', label: 'Key name', value: 'Production', required: true, maxLength: 128 },
      ],
      confirmText: 'Issue key',
    });
    if (!answer) return;
    await this.run(async () => {
      this.newKey.set(await firstValueFrom(this.api.issueKey(c.id, { name: answer['name'] })));
    }, 'Key issued.');
  }

  protected async activate(): Promise<void> {
    const c = this.selected()!;
    if (
      !(await this.dialogs.confirm({
        title: 'Activate this customer?',
        message: 'Their keys will be able to send messages from now on.',
        confirmText: 'Activate',
        tone: 'primary',
      }))
    )
      return;
    await this.run(() => firstValueFrom(this.api.activate(c.id)), 'The customer is active.');
  }

  protected async suspend(): Promise<void> {
    const c = this.selected()!;
    const answer = await this.dialogs.prompt({
      title: 'Suspend sending?',
      message: 'Their keys stop working at once, within seconds on every server.',
      fields: [
        {
          key: 'reason',
          label: 'Reason (kept on the record)',
          required: true,
          multiline: true,
          maxLength: 1000,
        },
      ],
      confirmText: 'Suspend',
    });
    if (!answer) return;
    await this.run(
      () => firstValueFrom(this.api.suspend(c.id, { reason: answer['reason'] })),
      'Sending suspended.',
    );
  }

  protected reactivate(): Promise<void> {
    const c = this.selected()!;
    return this.run(() => firstValueFrom(this.api.reactivate(c.id)), 'Sending resumed.');
  }

  protected async close(): Promise<void> {
    const c = this.selected()!;
    const answer = await this.dialogs.prompt({
      title: 'Close this account?',
      message: 'Every key is revoked and the account cannot be reopened. This cannot be undone.',
      fields: [
        {
          key: 'reason',
          label: 'Reason (kept on the record)',
          required: true,
          multiline: true,
          maxLength: 1000,
        },
      ],
      confirmText: 'Close account',
    });
    if (!answer) return;
    await this.run(
      () => firstValueFrom(this.api.close(c.id, { reason: answer['reason'] })),
      'Account closed.',
    );
  }

  protected async revokeKey(key: ApiCustomerKey): Promise<void> {
    const c = this.selected()!;
    if (
      !(await this.dialogs.confirm({
        title: 'Revoke this key?',
        message: `“${key.name}” stops working at once. The customer's other keys are not affected.`,
        confirmText: 'Revoke key',
      }))
    )
      return;
    await this.run(async () => {
      await firstValueFrom(this.api.revokeKey(c.id, key.id));
    }, 'Key revoked.');
  }

  protected async copyKey(key: CreatedApiKey): Promise<void> {
    try {
      await navigator.clipboard.writeText(key.secret ?? '');
      this.toasts.success('Key copied.', 'API customers');
    } catch {
      this.toasts.warning(
        'The key could not be copied. Select it and copy it by hand.',
        'API customers',
      );
    }
  }
}
