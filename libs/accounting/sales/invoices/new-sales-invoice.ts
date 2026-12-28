import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AccountMasterDataService } from '@autoreach/core/services/account-master-data.service';
import { PickerOption } from '@autoreach/core/services/pipeline.service';
import type { ProductDto } from '@autoreach/api/library/product.service';
import { WorkspaceProfileService } from '@autoreach/api/business/workspace-profile.service';
import {
  DeliveryChallanStatus,
  SalesInvoiceKind,
  SalesInvoiceStatus,
} from '@autoreach/api/sales/sales-enums';
import type { DeliveryChallanDto } from '@autoreach/api/sales/delivery-challan.models';
import { DeliveryChallanService } from '@autoreach/api/sales/delivery-challan.service';
import { CreateSalesInvoiceDto, SalesInvoiceDto } from '@autoreach/api/sales/sales-invoice.models';
import { SalesInvoiceService } from '@autoreach/api/sales/sales-invoice.service';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { amountInWords, minorUnits } from '@autoreach/core/util/money';
import { BillingDocumentSettingsService } from '@autoreach/api/business/billing-document-settings.service';
import type { BillingDocumentSettingsDto } from '@autoreach/api/business/models';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton } from '@autoreach/ui';
import { ArIcon } from '@autoreach/ui/icon';
import { errorMessage } from '@autoreach/core/util/error-message';
import { ArCatalogueItem, CatalogueSearch } from '@autoreach/crm';
import { ArSalesCustomer, SalesCustomerChoice } from '@autoreach/crm';
import { EMPTY_PARTY, SalesParty, defaultShipIndex, shipToText } from '@autoreach/crm';
import {
  InvoiceLine,
  blankInvoiceLine,
  editInvoiceLine,
  invoiceLineFromProduct,
  invoiceTotals,
  isStarted,
  lineTaxablePaise,
  plusDays,
  toInvoiceLines,
} from './new-sales-invoice.logic';
import { PickListStore } from '@autoreach/core/pick-lists/pick-list.store';
import { isValidGstin } from '@autoreach/core/util/gstin';

/** Today in the browser's time zone (yyyy-mm-dd); toISOString would give yesterday before 05:30 IST. */
const localToday = () => plusDays(new Date().toLocaleDateString('en-CA'), 0);

/**
 * A new sales invoice raised directly — not from an order or a challan — shown as the page at /sales/invoices/new. It is billed
 * to an account (and the contact person on it) or to a contact with no account; an account fills the GSTIN, billing and shipping
 * addresses, and the site decides the place of supply and so CGST + SGST or IGST. Each item's name searches the product
 * catalogue: picking one fills the item number, description, HSN, rate and GST. Saved as a draft, issued from its page.
 */
@Component({
  selector: 'ar-new-sales-invoice',
  imports: [ArTopbar, ArButton, ArIcon, ArSalesCustomer, ArCatalogueItem, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-sales-invoice.html',
  styleUrls: ['./new-sales-invoice.scss', './new-sales-invoice-2.scss'],
})
export class ArNewSalesInvoice {
  private readonly api = inject(SalesInvoiceService);
  private readonly orderApi = inject(SalesOrderService);
  protected readonly currencies = inject(CurrencyStore);
  private readonly toasts = inject(ToastService);
  private readonly masterData = inject(AccountMasterDataService);
  private readonly workspace = inject(WorkspaceProfileService);
  protected readonly catalogue = inject(CatalogueSearch);

  /** The invoice saved, or null when cancelled. */
  readonly closed = output<SalesInvoiceDto | null>();
  /** The customer to start with, e.g. from an account's Customer 360 (?customer=…&customerName=…). */
  readonly initialCustomer = input<PickerOption | null>(null);

  protected readonly Kind = SalesInvoiceKind;
  private readonly pickLists = inject(PickListStore);
  /** GST rates and payment terms come from the database (Settings → Pick lists). */
  protected readonly gstRates = computed(() =>
    this.pickLists.options('tax.gst-rate').map((o) => ({ value: Number(o.value), label: o.label })),
  );
  protected readonly paymentTerms = computed(() =>
    this.pickLists
      .options('sales.payment-term')
      .map((o) => ({ value: Number(o.value), label: o.label })),
  );

  protected readonly choice = signal<SalesCustomerChoice | null>(null);
  protected readonly party = signal<SalesParty>(EMPTY_PARTY);
  protected readonly kind = signal<SalesInvoiceKind>(SalesInvoiceKind.TaxInvoice);
  protected readonly gstin = signal('');
  protected readonly issueDate = signal(localToday());
  /** Days from the invoice date to the due date; null when a date was picked by hand. */
  protected readonly terms = signal<number | null>(30);
  protected readonly dueDate = signal(plusDays(localToday(), 30));
  protected readonly placeCode = signal('');
  protected readonly interState = signal(false);
  protected readonly billingAddress = signal('');
  protected readonly shippingAddress = signal('');
  protected readonly shipIndex = signal(-1);
  protected readonly notes = signal('');
  /** E-invoice details from the GST portal or another tool, for an invoice registered outside the app. */
  protected readonly irn = signal('');
  protected readonly qrCode = signal('');
  protected readonly ewayBill = signal('');
  protected readonly conditions = signal('');
  /** A credit or debit note adjusts one earlier invoice. */
  protected readonly isNote = computed(
    () => this.kind() === SalesInvoiceKind.CreditNote || this.kind() === SalesInvoiceKind.DebitNote,
  );
  protected readonly originalInvoiceId = signal('');
  /** A credit note for goods sent back: issuing it puts the goods back into stock. */
  protected readonly goodsReturned = signal(false);
  protected readonly isCreditNote = computed(() => this.kind() === SalesInvoiceKind.CreditNote);
  protected readonly challanId = signal('');

  // ---- Currency ------------------------------------------------------------------
  /** The currency picked for an invoice that follows nothing; empty is the workspace's base. */
  protected readonly pickedCurrency = signal('');
  private readonly challanOrderCurrency = signal<string | null>(null);
  /** What the invoice follows decides its currency: a note's original invoice, or the order behind a challan. */
  protected readonly followedCurrency = computed(() =>
    this.isNote()
      ? (this.priorInvoices().find((i) => i.id === this.originalInvoiceId())?.currency ?? null)
      : this.challanOrderCurrency(),
  );
  protected readonly invoiceCurrency = computed(
    () => this.followedCurrency() || this.pickedCurrency() || this.currencies.baseCurrency(),
  );
  /** Invoices are written in two-decimal currencies for now: the line prices are kept to paise and cents. */
  protected readonly currencyChoices = computed(() =>
    this.currencies.choices().filter((c) => minorUnits(c) === 2),
  );
  protected readonly showCurrency = computed(
    () => this.currencies.isMulti() || this.invoiceCurrency() !== this.currencies.baseCurrency(),
  );
  protected readonly currencySign = computed(() => this.currencies.symbol(this.invoiceCurrency()));
  /** The customer's issued invoices a note can be raised against. */
  protected readonly priorInvoices = signal<SalesInvoiceDto[]>([]);
  /** The customer's challans not yet invoiced, which an invoice can bill. */
  protected readonly challans = signal<DeliveryChallanDto[]>([]);
  private readonly challanApi = inject(DeliveryChallanService);
  protected readonly lines = signal<InvoiceLine[]>([blankInvoiceLine()]);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Mobile summary drawer open/close state (< 1200px) */
  protected readonly mobileSummaryOpen = signal(false);

  /** Our own GST state, to tell an inter-state supply from a local one. */
  private ownStateCode: string | null = null;

  /** States that have a GST code, for the place of supply. */
  protected readonly states = computed(() =>
    this.masterData
      .states()
      .map((name) => ({ name, code: this.masterData.stateCode(name) }))
      .filter((s): s is { name: string; code: string } => !!s.code)
      .sort((a, b) => a.code.localeCompare(b.code)),
  );

  /** GST is not charged on a Bill of Supply, nor on billing in a foreign currency. */
  protected readonly taxFree = computed(() => this.invoiceCurrency() !== 'INR');
  protected readonly noGst = computed(
    () => this.kind() === SalesInvoiceKind.BillOfSupply || this.taxFree(),
  );
  protected readonly totals = computed(() => invoiceTotals(this.lines(), this.noGst()));
  protected readonly wordsOfTotal = computed(() =>
    amountInWords(this.totals().taxable + this.totals().tax, this.invoiceCurrency()),
  );

  // ---- Where to pay, and the terms ---------------------------------------------------
  private readonly billingApi = inject(BillingDocumentSettingsService);
  private readonly billing = signal<BillingDocumentSettingsDto | null>(null);
  /** Printed on the invoice: the workspace's defaults to begin with (for the kind of document), then whatever is written here. */
  protected readonly bankDetails = signal('');
  private readonly bankEdited = signal(false);
  private readonly conditionsEdited = signal(false);

  protected setBankDetails(value: string): void {
    this.bankDetails.set(value);
    this.bankEdited.set(true);
  }

  protected setConditions(value: string): void {
    this.conditions.set(value);
    this.conditionsEdited.set(true);
  }
  protected readonly startedCount = computed(() => this.lines().filter(isStarted).length);
  protected readonly gstinInvalid = computed(() => {
    const g = this.gstin();
    return g.length === 15 && !isValidGstin(g);
  });

  constructor() {
    // The invoices and challans a document can point back to belong to the chosen customer.
    effect(() => {
      const customerId = this.choice()?.customer?.id;
      this.originalInvoiceId.set('');
      this.challanId.set('');
      this.priorInvoices.set([]);
      this.challans.set([]);
      if (customerId) void this.loadReferences(customerId);
    });
    // The bank details and terms start from the workspace's, for the kind of document, until they are edited here.
    effect(() => {
      const b = this.billing();
      const kind = this.kind();
      const note = this.isNote();
      if (!b) return;
      untracked(() => {
        if (!this.conditionsEdited()) {
          this.conditions.set(
            note
              ? ''
              : kind === SalesInvoiceKind.ProformaInvoice
                ? (b.proformaTerms ?? '')
                : (b.invoiceTerms ?? ''),
          );
        }
        if (!this.bankEdited()) this.bankDetails.set(note ? '' : (b.bankDetailsText ?? ''));
      });
    });
    firstValueFrom(this.billingApi.get({ skipHandleError: true }))
      .then((b) => this.billing.set(b))
      .catch(() => undefined);
    // An invoice for a challan is in the currency of the order behind it.
    effect(() => {
      const challan = this.challans().find((c) => c.id === this.challanId());
      this.challanOrderCurrency.set(null);
      if (challan?.salesOrderId) {
        void firstValueFrom(this.orderApi.get(challan.salesOrderId))
          .then((o) => this.challanOrderCurrency.set(o.currency || null))
          .catch(() => undefined);
      }
    });
    firstValueFrom(this.workspace.get({ skipHandleError: true }))
      .then((p) => {
        this.ownStateCode = p?.stateCode ?? null;
        if (this.placeCode()) this.setPlaceOfSupply(this.placeCode());
      })
      .catch(() => undefined);
  }

  private async loadReferences(customerId: string): Promise<void> {
    try {
      const [invoices, challans] = await Promise.all([
        firstValueFrom(
          this.api.getList(
            { customerId, maxResultCount: 200, skipCount: 0 },
            { skipHandleError: true },
          ),
        ),
        firstValueFrom(
          this.challanApi.getList(
            { customerId, maxResultCount: 200, skipCount: 0 },
            { skipHandleError: true },
          ),
        ),
      ]);
      if (this.choice()?.customer?.id !== customerId) return;
      this.priorInvoices.set(
        (invoices.items ?? []).filter(
          (i) =>
            (i.kind === SalesInvoiceKind.TaxInvoice || i.kind === SalesInvoiceKind.BillOfSupply) &&
            i.status !== SalesInvoiceStatus.Draft &&
            i.status !== SalesInvoiceStatus.Cancelled,
        ),
      );
      this.challans.set(
        (challans.items ?? []).filter(
          (c) =>
            c.status === DeliveryChallanStatus.Dispatched ||
            c.status === DeliveryChallanStatus.Delivered,
        ),
      );
    } catch {
      // Without the lists the document can still be made; it just is not linked.
    }
  }

  // ---- Customer ------------------------------------------------------------------

  /** A new customer choice; a new account (or none) refills the GSTIN, addresses and place of supply from it. */
  protected onCustomer(choice: SalesCustomerChoice): void {
    this.choice.set(choice);
    this.error.set(null);
    if (choice.party === this.party()) return;
    const party = choice.party;
    this.party.set(party);
    this.gstin.set(party.gstin ?? '');
    this.billingAddress.set(party.billingAddress);
    const index = defaultShipIndex(party);
    if (index >= 0) {
      this.chooseShipTo(index);
    } else {
      this.shipIndex.set(-1);
      this.shippingAddress.set(party.billingAddress);
      this.setPlaceOfSupply(party.billingStateCode ?? '');
    }
  }

  /** Goods going to a site: its address, and its state as the place of supply. */
  protected chooseShipTo(index: number): void {
    this.shipIndex.set(index);
    this.shippingAddress.set(shipToText(this.party(), index));
    const site = this.party().shipTo[index];
    if (site?.gstin) this.gstin.set(site.gstin);
    this.setPlaceOfSupply(site?.stateCode ?? this.party().billingStateCode ?? '');
  }

  protected setGstin(value: string): void {
    const g = value.toUpperCase().replace(/\s/g, '');
    this.gstin.set(g);
    if (/^[0-9]{2}/.test(g) && !this.placeCode()) this.setPlaceOfSupply(g.slice(0, 2));
  }

  protected setPlaceOfSupply(code: string): void {
    this.placeCode.set(code);
    if (code && this.ownStateCode) this.interState.set(code !== this.ownStateCode);
  }

  // ---- Dates ---------------------------------------------------------------------

  protected setIssueDate(value: string): void {
    if (!value) return;
    this.issueDate.set(value);
    const t = this.terms();
    if (t !== null) this.dueDate.set(plusDays(value, t));
  }

  protected setTerms(value: string): void {
    if (value === 'custom') {
      this.terms.set(null);
      return;
    }
    const days = +value;
    this.terms.set(days);
    this.dueDate.set(plusDays(this.issueDate(), days));
  }

  protected setDueDate(value: string): void {
    if (!value) return;
    this.dueDate.set(value);
    const match = this.paymentTerms().find((d) => plusDays(this.issueDate(), d.value) === value);
    this.terms.set(match?.value ?? null);
  }

  // ---- Items ---------------------------------------------------------------------

  protected addLine(): void {
    this.lines.update((ls) => [...ls, blankInvoiceLine()]);
  }

  protected removeLine(index: number): void {
    this.lines.update((ls) => (ls.length > 1 ? ls.filter((_, i) => i !== index) : ls));
  }

  protected patchLine(index: number, patch: Partial<InvoiceLine>): void {
    this.lines.update((ls) => ls.map((l, i) => (i === index ? editInvoiceLine(l, patch) : l)));
  }

  protected pickItem(index: number, p: ProductDto): void {
    this.lines.update((ls) =>
      ls.map((l, i) =>
        i === index
          ? invoiceLineFromProduct(
              p,
              l,
              this.gstRates().map((r) => r.value),
              (minor) =>
                this.currencies.baseCurrency() === this.invoiceCurrency()
                  ? minor
                  : this.currencies.convert(
                      minor,
                      this.currencies.baseCurrency(),
                      this.invoiceCurrency(),
                    ),
            )
          : l,
      ),
    );
  }

  protected taxable(l: InvoiceLine): number {
    return lineTaxablePaise(l);
  }

  /** New invoices that follow nothing only: otherwise the order's or the original invoice's currency applies. */
  protected setCurrency(code: string): void {
    if (code === this.pickedCurrency()) return;
    this.pickedCurrency.set(code);
    if (this.lines().some((l) => Number(l.unitPrice) > 0)) {
      this.toasts.warning(
        'Prices already entered were not converted. Check each line.',
        'Sales invoice',
      );
    }
  }

  protected money(paise: number): string {
    return (paise / 100).toLocaleString(this.invoiceCurrency() === 'INR' ? 'en-IN' : 'en', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  // ---- Interactions --------------------------------------------------------------

  protected toggleMobileSummary(): void {
    this.mobileSummaryOpen.update((v) => !v);
  }

  protected cancel(): void {
    this.closed.emit(null);
  }

  // ---- Save ----------------------------------------------------------------------

  protected async save(): Promise<void> {
    const choice = this.choice();
    const customer = choice?.customer;
    if (!customer) {
      this.error.set(
        choice?.mode === 'contact'
          ? 'Pick the contact this invoice is for.'
          : 'Choose the account and the contact person this invoice is for.',
      );
      return;
    }
    const gstin = this.gstin().trim();
    if (gstin && !isValidGstin(gstin)) {
      this.error.set("That GSTIN isn't valid. It has 15 characters, like 27ABCDE1234F1Z5.");
      return;
    }
    const started = this.lines().filter(isStarted);
    if (!started.length) {
      this.error.set('Add at least one item: pick it from the catalogue or type its name.');
      return;
    }
    if (started.some((l) => !(l.quantity > 0))) {
      this.error.set('Every item needs a quantity above zero.');
      return;
    }
    if (this.dueDate() < this.issueDate()) {
      this.error.set('The due date cannot be before the invoice date.');
      return;
    }

    if (this.isNote() && !this.originalInvoiceId()) {
      this.error.set('A credit or debit note needs the invoice it adjusts.');
      return;
    }

    const irn = this.irn().trim();
    const eway = this.ewayBill().replace(/\s/g, '');
    if (irn && !/^[0-9a-fA-F]{64}$/.test(irn)) {
      this.error.set('An IRN is 64 letters and digits (0–9, a–f), as shown on the GST portal.');
      return;
    }
    if (eway && !/^[0-9]{12}$/.test(eway)) {
      this.error.set('An e-way bill number has 12 digits.');
      return;
    }
    if (this.qrCode().trim() && !irn) {
      this.error.set('Enter the IRN that goes with the signed QR code.');
      return;
    }

    const noGst = this.noGst();
    // Null leaves it to the server's defaults; a string (even blank) is what the invoice prints.
    const sendBilling =
      !this.isNote() && (!!this.billing() || this.bankEdited() || this.conditionsEdited());
    const input: CreateSalesInvoiceDto = {
      kind: this.kind(),
      customerId: customer.id,
      customerAccountId: choice.accountId ?? undefined,
      customerGstin: gstin || undefined,
      billingAddress: this.billingAddress().trim() || undefined,
      shippingAddress: this.shippingAddress().trim() || undefined,
      placeOfSupplyStateCode: this.placeCode() || undefined,
      isInterState: this.interState(),
      issueDateUtc: new Date(`${this.issueDate()}T00:00:00`).toISOString(),
      dueDateUtc: new Date(`${this.dueDate()}T00:00:00`).toISOString(),
      discountInPaise: 0,
      notes: this.notes().trim() || undefined,
      termsAndConditions: sendBilling ? this.conditions().trim() : undefined,
      bankDetails: sendBilling ? this.bankDetails().trim() : undefined,
      currency: this.followedCurrency() ? undefined : this.pickedCurrency() || undefined,
      originalInvoiceId: this.isNote() ? this.originalInvoiceId() || undefined : undefined,
      goodsReturned: this.isCreditNote() ? this.goodsReturned() : undefined,
      deliveryChallanId: !this.isNote() ? this.challanId() || undefined : undefined,
      lines: toInvoiceLines(this.lines(), noGst),
      irn: irn || undefined,
      qrCodeData: this.qrCode().trim() || undefined,
      eWayBillNumber: eway || undefined,
    };

    this.busy.set(true);
    this.error.set(null);
    try {
      const created = await firstValueFrom(this.api.create(input));
      this.closed.emit(created);
    } catch (e: unknown) {
      this.error.set(errorMessage(e, 'The invoice could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
