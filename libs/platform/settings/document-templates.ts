import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { DocumentTemplateService } from '@autoreach/api/business/document-template.service';
import {
  type DocumentTemplateOptionDto,
  PrintDocumentKind,
  PrintTemplate,
} from '@autoreach/api/business/models';
import { ArBanner, ArButton } from '@autoreach/ui';

type Slot = 'quotation' | 'salesOrder' | 'invoice';

/**
 * The PDF look of the workspace's quotations, sales orders and invoices. Each kind of document has its own choice; any single document
 * can still be downloaded in another look from its own page.
 */
@Component({
  selector: 'ar-document-templates',
  imports: [ArTopbar, ArButton, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Document templates"
      subtitle="How your quotations, sales orders and invoices look as a PDF"
      help="Pick a look for each kind of document. Classic is the plain one; Modern has a header band in your brand colour with your logo; Compact is smaller and fits more rows to a page. The content is the same in all of them. You can still choose another look for a single document when you download it. A quotation already sent to a customer keeps the look it was sent in."
    >
      @if (canEdit()) {
        <button ar-button variant="primary" [disabled]="busy() || loading()" (click)="save()">
          {{ busy() ? 'Saving…' : 'Save' }}
        </button>
      }
    </ar-topbar>

    <div class="dt ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (!canEdit()) {
        <ar-banner tone="teal"
          >Only someone who manages the workspace can change these. You can still open a
          sample.</ar-banner
        >
      }

      @for (s of slots; track s.slot) {
        <section class="block">
          <h2 class="block__t">{{ s.title }}</h2>
          <div class="cards" role="radiogroup" [attr.aria-label]="s.title + ' look'">
            @for (o of options(); track o.template) {
              <div class="card" [class.card--on]="choice()[s.slot] === o.template">
                <button
                  type="button"
                  class="card__pick"
                  role="radio"
                  [attr.aria-checked]="choice()[s.slot] === o.template"
                  [disabled]="!canEdit()"
                  (click)="pick(s.slot, o.template)"
                >
                  <span class="mini" [attr.data-look]="o.template" aria-hidden="true">
                    <span class="mini__head"></span>
                    <span class="mini__row"></span>
                    <span class="mini__row"></span>
                    <span class="mini__row"></span>
                    <span class="mini__total"></span>
                  </span>
                  <strong class="card__name">{{ o.name }}</strong>
                  <span class="card__text">{{ o.description }}</span>
                </button>
                <button
                  ar-button
                  variant="ghost"
                  type="button"
                  [disabled]="previewing() !== null"
                  (click)="sample(s.kind, o)"
                >
                  {{ previewing() === s.kind + '-' + o.template ? 'Preparing…' : 'See a sample' }}
                </button>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }
    .dt {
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
    }
    .block__t {
      margin: 0 0 var(--ar-space-3h);
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .cards {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--ar-space-3h);
    }
    .card {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      align-items: stretch;
    }
    .card__pick {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
      text-align: left;
      padding: var(--ar-space-3);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      cursor: pointer;
    }
    .card--on .card__pick {
      border-color: var(--ar-teal-500, #0d9488);
      box-shadow: 0 0 0 2px var(--ar-teal-100, #ccfbf1);
    }
    .card__pick:disabled {
      cursor: default;
    }
    .card__name {
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .card__text {
      font: 400 var(--ar-fs-xs) / 1.4 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    /* A small drawing of each look: head, rows and total. */
    .mini {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
      height: 96px;
      padding: var(--ar-space-2);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-100);
      border-radius: var(--ar-radius-xs);
    }
    .mini__head {
      height: 10px;
      border-bottom: 2px solid #1a1d21;
    }
    .mini__row {
      height: 6px;
      border-bottom: 1px solid var(--ar-bg-100);
    }
    .mini__total {
      height: 8px;
      width: 45%;
      margin-left: auto;
      margin-top: auto;
      border-top: 2px solid #1a1d21;
    }
    .mini[data-look='1'] .mini__head {
      height: 14px;
      margin: -8px -8px 3px;
      background: #1f3864;
      border: 0;
    }
    .mini[data-look='1'] .mini__row:nth-child(odd) {
      background: var(--ar-bg-50);
    }
    .mini[data-look='1'] .mini__total {
      background: #1f3864;
      border: 0;
    }
    .mini[data-look='2'] {
      gap: var(--ar-space-0h);
    }
    .mini[data-look='2'] .mini__head {
      height: 6px;
      border-bottom-width: 1px;
    }
    .mini[data-look='2'] .mini__row {
      height: 3px;
    }
    .mini[data-look='2'] .mini__total {
      height: 5px;
      border-top-width: 1px;
    }
    @include bp.small {
      .cards {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class ArDocumentTemplates {
  private readonly api = inject(DocumentTemplateService);
  private readonly toasts = inject(ToastService);
  private readonly permissions = inject(PermissionService);

  protected readonly canEdit = grantedPolicy(
    'AutoReach.Branding.Manage || AutoReach.Administration.ManageTenants',
    this.permissions,
  );

  protected readonly slots: { slot: Slot; kind: PrintDocumentKind; title: string }[] = [
    { slot: 'quotation', kind: PrintDocumentKind.Quotation, title: 'Quotations' },
    { slot: 'salesOrder', kind: PrintDocumentKind.SalesOrder, title: 'Sales orders' },
    {
      slot: 'invoice',
      kind: PrintDocumentKind.Invoice,
      title: 'Invoices, proforma invoices and credit notes',
    },
  ];

  protected readonly options = signal<DocumentTemplateOptionDto[]>([]);
  protected readonly choice = signal<Record<Slot, PrintTemplate>>({
    quotation: PrintTemplate.Classic,
    salesOrder: PrintTemplate.Classic,
    invoice: PrintTemplate.Classic,
  });
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** The sample being prepared, as "kind-look". */
  protected readonly previewing = signal<string | null>(null);
  protected readonly hasOptions = computed(() => this.options().length > 0);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const d = await firstValueFrom(this.api.get());
      this.options.set(d.options);
      this.choice.set({ quotation: d.quotation, salesOrder: d.salesOrder, invoice: d.invoice });
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The document templates could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected pick(slot: Slot, template: PrintTemplate): void {
    if (!this.canEdit()) return;
    this.choice.update((c) => ({ ...c, [slot]: template }));
  }

  /** Opens a real sample PDF in this look, with the workspace's own details, colour and logo. */
  protected async sample(
    kind: PrintDocumentKind,
    option: DocumentTemplateOptionDto,
  ): Promise<void> {
    // Open the tab now, in the click, so the browser does not take it for a pop-up; the PDF goes in when it is ready.
    const tab = window.open('', '_blank');
    this.previewing.set(`${kind}-${option.template}`);
    try {
      const blob = await firstValueFrom(this.api.preview(kind, option.template));
      const url = URL.createObjectURL(blob);
      if (tab) tab.location.href = url;
      else window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: unknown) {
      tab?.close();
      this.toasts.error(readApiError(e, 'The sample could not be made.'));
    } finally {
      this.previewing.set(null);
    }
  }

  protected async save(): Promise<void> {
    if (!this.canEdit() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.update({ ...this.choice() }));
      this.toasts.success('Saved. New PDFs use these looks.');
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The document templates could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
