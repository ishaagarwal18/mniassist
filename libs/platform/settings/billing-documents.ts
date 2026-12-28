import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { BillingDocumentSettingsService } from '@autoreach/api/business/billing-document-settings.service';
import type { UpdateBillingDocumentSettingsInput } from '@autoreach/api/business/models';
import { ArBanner, ArButton } from '@autoreach/ui';

type Field = keyof UpdateBillingDocumentSettingsInput;

const EMPTY: Record<Field, string> = {
  bankAccountName: '',
  bankName: '',
  bankBranch: '',
  bankAddress: '',
  bankAccountNumber: '',
  bankIfsc: '',
  bankSwift: '',
  bankIban: '',
  bankUpiId: '',
  quotationTerms: '',
  proformaTerms: '',
  invoiceTerms: '',
};

/**
 * The bank details and the terms and conditions printed on quotations, proforma invoices and invoices. They are the defaults: each
 * document starts with a copy and can be edited on that document.
 */
@Component({
  selector: 'ar-billing-documents',
  imports: [ArTopbar, ArButton, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Bank details and terms"
      subtitle="Printed on quotations, proforma invoices and invoices"
      help="Your bank account and your terms and conditions, as they print under the totals. Each new quotation, proforma invoice and invoice starts with a copy of these, and you can change them on that document before you send it. Changing them here does not change documents already made."
    >
      @if (canEdit()) {
        <button ar-button variant="primary" [disabled]="busy() || loading()" (click)="save()">
          {{ busy() ? 'Saving…' : 'Save' }}
        </button>
      }
    </ar-topbar>

    <form class="bd ar-scroll" (submit)="$event.preventDefault(); save()">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (!canEdit()) {
        <ar-banner tone="teal"
          >Only someone who manages the workspace can change these details.</ar-banner
        >
      }

      <section class="block">
        <h2 class="block__t">Bank details</h2>
        <div class="grid">
          @for (f of bankFields; track f.key) {
            <label class="fld" [class.fld--wide]="f.wide">
              <span class="fld__k">{{ f.label }}</span>
              <input
                class="ar-field__input"
                [class.ar-mono]="f.mono"
                [maxLength]="f.max"
                [readOnly]="!canEdit()"
                [placeholder]="f.hint"
                [value]="v()[f.key]"
                (input)="set(f.key, $any($event.target).value)"
              />
            </label>
          }
        </div>
        <p class="fld__hint">
          Add the SWIFT code (and IBAN where your bank uses one) so customers abroad can pay you.
        </p>
        @if (preview(); as p) {
          <div class="preview">
            <span class="preview__k">How it prints</span>
            <pre class="preview__text">{{ p }}</pre>
          </div>
        }
      </section>

      <section class="block">
        <h2 class="block__t">Terms and conditions</h2>
        @for (t of termFields; track t.key) {
          <label class="fld fld--wide">
            <span class="fld__k">{{ t.label }}</span>
            <textarea
              class="ar-field__input"
              rows="5"
              maxlength="4000"
              [readOnly]="!canEdit()"
              [placeholder]="t.hint"
              [value]="v()[t.key]"
              (input)="set(t.key, $any($event.target).value)"
            ></textarea>
          </label>
        }
      </section>
    </form>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }
    .bd {
      flex: 1;
      min-height: 0;
      padding: var(--ar-space-4h) var(--ar-space-6) var(--ar-space-7);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      max-width: var(--ar-page-form);
    }
    .block {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-5) var(--ar-space-6);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3h);
    }
    .block__t {
      margin: 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--ar-space-3h) var(--ar-space-4);
    }
    .fld {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
      min-width: 0;
    }
    .fld--wide {
      grid-column: 1 / -1;
    }
    .fld__k {
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .fld__hint {
      margin: 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .preview {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
    }
    .preview__k {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ar-ink-400);
    }
    .preview__text {
      margin: 0;
      font: 400 var(--ar-fs-sm) / 1.5 var(--ar-font-sans);
      color: var(--ar-ink-700);
      white-space: pre-wrap;
    }
  `,
})
export class ArBillingDocuments {
  private readonly api = inject(BillingDocumentSettingsService);
  private readonly toasts = inject(ToastService);
  private readonly permissions = inject(PermissionService);

  protected readonly canEdit = grantedPolicy(
    'AutoReach.Branding.Manage || AutoReach.Administration.ManageTenants',
    this.permissions,
  );

  protected readonly bankFields: {
    key: Field;
    label: string;
    hint: string;
    max: number;
    wide?: boolean;
    mono?: boolean;
  }[] = [
    {
      key: 'bankAccountName',
      label: 'Account name',
      hint: 'As held at the bank',
      max: 200,
      wide: true,
    },
    { key: 'bankName', label: 'Bank', hint: 'e.g. HDFC Bank', max: 200 },
    { key: 'bankBranch', label: 'Branch', hint: '', max: 200 },
    {
      key: 'bankAddress',
      label: 'Bank address',
      hint: 'Needed for some payments from abroad',
      max: 500,
      wide: true,
    },
    { key: 'bankAccountNumber', label: 'Account number', hint: '', max: 40, mono: true },
    { key: 'bankIfsc', label: 'IFSC', hint: 'e.g. HDFC0001234', max: 20, mono: true },
    {
      key: 'bankSwift',
      label: 'SWIFT / BIC',
      hint: 'For payments from abroad',
      max: 20,
      mono: true,
    },
    { key: 'bankIban', label: 'IBAN', hint: 'Only if your bank has one', max: 40, mono: true },
    { key: 'bankUpiId', label: 'UPI ID', hint: 'e.g. company@bank', max: 100 },
  ];

  protected readonly termFields: { key: Field; label: string; hint: string }[] = [
    {
      key: 'quotationTerms',
      label: 'Quotation terms',
      hint: 'e.g. Valid for 30 days. Delivery 4 to 6 weeks from order.',
    },
    {
      key: 'proformaTerms',
      label: 'Proforma invoice terms',
      hint: 'e.g. Goods are released on receipt of payment.',
    },
    {
      key: 'invoiceTerms',
      label: 'Invoice terms',
      hint: 'e.g. Payment within 30 days of the invoice date.',
    },
  ];

  protected readonly v = signal<Record<Field, string>>({ ...EMPTY });
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  /** The bank details as they will print: one line for each that is filled in. */
  protected readonly preview = computed(() => {
    const d = this.v();
    const lines: [string, string][] = [
      ['Account name', d.bankAccountName],
      ['Bank', d.bankName],
      ['Branch', d.bankBranch],
      ['Bank address', d.bankAddress],
      ['Account no.', d.bankAccountNumber],
      ['IFSC', d.bankIfsc.toUpperCase()],
      ['SWIFT / BIC', d.bankSwift.toUpperCase()],
      ['IBAN', d.bankIban.toUpperCase()],
      ['UPI', d.bankUpiId],
    ];
    return lines
      .filter(([, value]) => value.trim())
      .map(([label, value]) => `${label}: ${value.trim()}`)
      .join('\n');
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const s = await firstValueFrom(this.api.get());
      this.v.set(
        Object.fromEntries(
          (Object.keys(EMPTY) as Field[]).map((k) => [
            k,
            (s[k] as string | null | undefined) ?? '',
          ]),
        ) as Record<Field, string>,
      );
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The bank details and terms could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected set(key: Field, value: string): void {
    this.v.update((d) => ({ ...d, [key]: value }));
  }

  protected async save(): Promise<void> {
    if (!this.canEdit() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.update({ ...this.v() }));
      this.toasts.success(
        'Saved. New quotations, proforma invoices and invoices start with these.',
      );
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The bank details and terms could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
