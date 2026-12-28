import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  DocumentPostingForm,
  DocumentPostingService,
  DocumentPostingSettingsDto,
} from '@autoreach/api/finance/document-posting.service';
import { ArBanner, ArButton, ArCard } from '@autoreach/ui';

type AccountKey = Exclude<keyof DocumentPostingForm, 'postInvoices' | 'postBills' | 'postPayments'>;

/** Whether issued sales invoices and approved vendor bills post to the ledger, and to which accounts. Off by default. */
@Component({
  selector: 'ar-document-posting',
  imports: [ArTopbar, ArBanner, ArButton, ArCard, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Document posting"
      subtitle="Sales invoices and vendor bills in the ledger"
      help="Off by default. Turn it on once your accountant has agreed the accounts."
    >
      <a ar-button variant="ghost" routerLink="/finance/chart-of-accounts">Chart of accounts</a>
    </ar-topbar>
    <div class="dp ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (loaded(); as ps) {
        <ar-card heading="Sales invoices">
          <p class="dp__muted">
            An issued tax invoice, bill of supply or debit note debits receivables and credits sales
            and output tax. A credit note does the reverse, and cancelling an invoice reverses it.
            Each document posts once.
          </p>
          <label class="dp__check">
            <input
              type="checkbox"
              [checked]="form().postInvoices"
              [disabled]="!canEdit()"
              (change)="patch({ postInvoices: $any($event.target).checked })"
            />
            Post issued sales invoices
          </label>
          <div class="dp__grid">
            @for (f of invoiceFields; track f.key) {
              <label class="ar-field">
                <span class="ar-field__label">{{ f.label }}</span>
                <select
                  class="ar-field__input"
                  [disabled]="!canEdit()"
                  (change)="setAccount(f.key, $any($event.target).value)"
                >
                  <option value="" [selected]="!form()[f.key]">Choose an account</option>
                  @for (a of ps.accounts; track a.id) {
                    <option [value]="a.id" [selected]="a.id === form()[f.key]">
                      {{ a.code }} · {{ a.name }}
                    </option>
                  }
                </select>
              </label>
            }
          </div>
        </ar-card>
        <ar-card heading="Vendor bills">
          <p class="dp__muted">
            An approved vendor bill debits purchases and input tax and credits payables; cancelling
            it reverses that. TDS is not booked here: it comes off when the bill is paid.
          </p>
          <label class="dp__check">
            <input
              type="checkbox"
              [checked]="form().postBills"
              [disabled]="!canEdit()"
              (change)="patch({ postBills: $any($event.target).checked })"
            />
            Post approved vendor bills
          </label>
          <div class="dp__grid">
            @for (f of billFields; track f.key) {
              <label class="ar-field">
                <span class="ar-field__label">{{ f.label }}</span>
                <select
                  class="ar-field__input"
                  [disabled]="!canEdit()"
                  (change)="setAccount(f.key, $any($event.target).value)"
                >
                  <option value="" [selected]="!form()[f.key]">Choose an account</option>
                  @for (a of ps.accounts; track a.id) {
                    <option [value]="a.id" [selected]="a.id === form()[f.key]">
                      {{ a.code }} · {{ a.name }}
                    </option>
                  }
                </select>
              </label>
            }
          </div>
        </ar-card>
        <ar-card heading="Payments">
          <p class="dp__muted">
            A customer receipt debits the bank and credits receivables. A supplier payment debits
            payables, credits the bank for what was paid and credits TDS payable for the TDS held
            back, split across part payments. Needs invoice and bill posting on.
          </p>
          <label class="dp__check">
            <input
              type="checkbox"
              [checked]="!!form().postPayments"
              [disabled]="!canEdit()"
              (change)="patch({ postPayments: $any($event.target).checked })"
            />
            Post receipts and supplier payments
          </label>
          <div class="dp__grid">
            @for (f of paymentFields; track f.key) {
              <label class="ar-field">
                <span class="ar-field__label">{{ f.label }}</span>
                <select
                  class="ar-field__input"
                  [disabled]="!canEdit()"
                  (change)="setAccount(f.key, $any($event.target).value)"
                >
                  <option value="" [selected]="!form()[f.key]">Choose an account</option>
                  @for (a of ps.accounts; track a.id) {
                    <option [value]="a.id" [selected]="a.id === form()[f.key]">
                      {{ a.code }} · {{ a.name }}
                    </option>
                  }
                </select>
              </label>
            }
          </div>
        </ar-card>
        @if (canEdit()) {
          <div>
            <button ar-button type="button" variant="primary" (click)="save()">Save</button>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .dp {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .dp__muted {
      margin: 0 0 var(--ar-space-2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .dp__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      margin-bottom: var(--ar-space-2);
    }
    .dp__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--ar-space-2h);
    }
  `,
})
export class ArDocumentPosting {
  private readonly api = inject(DocumentPostingService);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  protected readonly canEdit = grantedPolicy('AutoReach.ChartOfAccounts.Update', this.permissions);
  protected readonly loaded = signal<DocumentPostingSettingsDto | null>(null);
  protected readonly form = signal<DocumentPostingForm>({ postInvoices: false, postBills: false });
  protected readonly error = signal<string | null>(null);
  protected readonly invoiceFields: { key: AccountKey; label: string }[] = [
    { key: 'receivablesAccountId', label: 'Receivables (what customers owe)' },
    { key: 'salesAccountId', label: 'Sales' },
    { key: 'outputTaxAccountId', label: 'Output tax (GST payable)' },
  ];
  protected readonly paymentFields: { key: AccountKey; label: string }[] = [
    { key: 'bankAccountId', label: 'Bank (money in and out)' },
    { key: 'tdsAccountId', label: 'TDS payable' },
  ];
  protected readonly billFields: { key: AccountKey; label: string }[] = [
    { key: 'payablesAccountId', label: 'Payables (what you owe suppliers)' },
    { key: 'purchasesAccountId', label: 'Purchases' },
    { key: 'inputTaxAccountId', label: 'Input tax (GST credit)' },
  ];

  constructor() {
    void this.load();
  }

  protected setAccount(key: AccountKey, value: string): void {
    this.form.update((f) => ({ ...f, [key]: value || null }));
  }

  protected patch(change: Partial<DocumentPostingForm>): void {
    this.form.update((f) => ({ ...f, ...change }));
  }

  private fill(p: DocumentPostingSettingsDto): void {
    this.loaded.set(p);
    const { accounts: _accounts, ...form } = p;
    void _accounts;
    this.form.set(form);
  }

  private async load(): Promise<void> {
    try {
      this.fill(await firstValueFrom(this.api.get()));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the posting settings.'));
    }
  }

  protected async save(): Promise<void> {
    try {
      this.fill(await firstValueFrom(this.api.update(this.form())));
      this.toasts.success('Document posting settings saved.');
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The posting settings could not be saved.'));
    }
  }
}
