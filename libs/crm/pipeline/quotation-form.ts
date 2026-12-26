import { ArCatalogueItem } from './catalogue-item';
import type { ProductDto } from '@autoreach/api/library/product.service';
import { ArQuotationActions } from './quotation-actions';
import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  OnInit,
  signal,
  untracked,
} from '@angular/core';
import { ArQuoteRevisions } from './quote-revisions';
import { ArCustomerQuotes } from './customer-quotes';
import { SpaOptionDto, SpaService } from '@autoreach/api/oem/oem-pricing.service';
import { SpaLineFindings, spaFindings, spaMargins } from './spa-line.logic';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import {
  EnquiryDetail,
  PickerOption,
  PipelineStore,
} from '@autoreach/core/services/pipeline.service';
import { ArIcon } from '@autoreach/ui/icon';
import { TemplateService } from '@autoreach/core/services/template.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { formatMoney, minorUnits } from '@autoreach/core/util/money';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { PrintTemplate } from '@autoreach/api/business/models';
import { rememberLook, rememberedLook } from '@autoreach/core/util/pdf-look';
import { quoteRowsFromItems } from './enquiry-items.logic';
import { amountInWords } from '@autoreach/core/util/money';
import { BillingDocumentSettingsService } from '@autoreach/api/business/billing-document-settings.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { ContactService as ContactApi } from '@autoreach/api/contacts/contact.service';
import { CustomerAccountService } from '@autoreach/api/contacts/customer-account.service';
import type { ContactDto } from '@autoreach/api/contacts/models';
import { PriceListDto } from '@autoreach/api/library';
import {
  CatalogueMatchDto,
  QuotationDto,
  QuotationState,
  QuotePriceSource,
  RepriceResultDto,
} from '@autoreach/api/pipeline';
import { ArBanner, ArButton, ArCard, ArChip, ArState } from '@autoreach/ui';
import { ChipTone } from '@autoreach/ui/chip';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArGrid } from '@autoreach/ui/grid';
import { ArContactPicker } from '@autoreach/communication';
import { QuoteContext, QuoteEditorApi } from './quote-editor.api';
import {
  QuoteRow,
  belowListPaise,
  belowMinimum,
  blankRow,
  lineTotalPaise,
  rowFromLine,
  rowFromMatch,
  totalsOf,
} from './quote-pricing';
import {
  QuoteFor,
  QuoteHeader,
  QuoteRecipient,
  canIssueState,
  isQuotationLocked,
  isUnpriced,
  parseEmails,
  quotationPayload,
  unreachable,
  validateIssue,
  validateQuotation,
} from './quotation-form.logic';

/** A manual quotation is for a person, or for a company account (addressed to one of its people). */
export type ManualFor = 'contact' | 'account';

const personName = (c: ContactDto): string =>
  c.displayName || c.waId || c.emailAddress || 'Unnamed';

const STATE_LABEL: Record<QuotationState, { label: string; tone: ChipTone }> = {
  [QuotationState.Draft]: { label: 'draft', tone: 'neutral' },
  [QuotationState.Issued]: { label: 'issued', tone: 'amber' },
  [QuotationState.Revised]: { label: 'revised', tone: 'amber' },
  [QuotationState.Won]: { label: 'won', tone: 'good' },
  [QuotationState.Lost]: { label: 'lost', tone: 'bad' },
  [QuotationState.Expired]: { label: 'expired', tone: 'warn' },
};

/**
 * A quotation on its own page: who it is for (an open enquiry, or a customer directly for a manual quotation), its lines
 * priced from the catalogue or typed by hand, and issuing it to the customer. `/quotations/new` creates one
 * (`?enquiry=<id>`, or `?contact=<id>&name=` / `?account=<id>&name=` for a manual one); `/quotations/:id/edit` changes one, or shows
 * a decided one. Issuing sends it on WhatsApp and/or by email, to the quotation's contact and any other people of the same account.
 */
@Component({
  selector: 'ar-quotation-form',
  imports: [
    ArQuotationActions,
    ArTopbar,
    ArButton,
    ArCard,
    ArChip,
    ArBanner,
    ArContactPicker,
    ArGrid,
    GridModule,
    ArQuoteRevisions,
    ArCustomerQuotes,
    ArCatalogueItem,
    ArState,
    ArIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quotation-form.html',
  styleUrls: ['./quotation-form.scss', './quotation-form-2.scss'],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeEnquiryDropdown()',
  },
})
export class ArQuotationForm implements OnInit {
  private readonly hostEl = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly origin = inject(CockpitOriginService);
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly spaApi = inject(SpaService);
  private readonly store = inject(PipelineStore);
  private readonly api = inject(QuoteEditorApi);
  protected readonly currencies = inject(CurrencyStore);

  /** The currency picked for a new quotation; empty is the workspace's base. A saved quotation shows its own. */
  protected readonly currency = signal('');
  protected readonly quoteCurrency = computed(
    () => this.currency() || this.currencies.baseCurrency(),
  );
  /** Quotes are written in two-decimal currencies for now: the line editor keeps prices to paise and cents. */
  protected readonly currencyChoices = computed(() =>
    this.currencies.choices().filter((c) => minorUnits(c) === 2),
  );
  protected readonly showCurrency = computed(
    () => this.currencies.isMulti() || this.quoteCurrency() !== this.currencies.baseCurrency(),
  );
  protected readonly priceHeader = computed(() =>
    this.quoteCurrency() === 'INR'
      ? 'Price ₹'
      : 'Price ' + this.currencies.symbol(this.quoteCurrency()),
  );
  private readonly contactsApi = inject(ContactApi);
  private readonly accountsApi = inject(CustomerAccountService);
  private readonly templateStore = inject(TemplateService);

  protected readonly canCreate = grantedPolicy('AutoReach.Quotations.Create', this.permissions);
  protected readonly canUpdate = grantedPolicy('AutoReach.Quotations.Update', this.permissions);
  protected readonly canIssuePolicy = grantedPolicy('AutoReach.Quotations.Issue', this.permissions);
  /** May use special prices from OEMs on lines. */
  protected readonly canSpa = grantedPolicy('AutoReach.Spa', this.permissions);
  /** The line whose SPA picker is open, and what it offers. */
  protected readonly spaPickerFor = signal<number | null>(null);
  protected readonly spaOptions = signal<SpaOptionDto[]>([]);

  /** Null on the new page; the saved quotation on the edit page. */
  protected readonly quote = signal<QuotationDto | null>(null);
  protected readonly isNew = signal(true);

  // ---- Who it is for (new only) --------------------------------------------
  protected readonly header = signal<QuoteHeader>({
    mode: 'enquiry',
    enquiryId: '',
    contactId: '',
    title: '',
  });
  /** Open enquiries on the board; it may still be loading when the page opens, so this follows it. */
  protected readonly enquiryOptions = computed(() => this.store.openEnquiryOptions());
  protected readonly openEnquiryCards = computed(() =>
    this.store.board().flatMap((col) =>
      col.cards.map((card) => ({
        ...card,
        stageLabel: col.label,
      })),
    ),
  );
  protected readonly enquiryDropdownOpen = signal(false);
  protected readonly enquirySearch = signal('');
  protected readonly hoveredEnquiryId = signal<string | null>(null);
  protected readonly enquiryPreviewCache = signal<
    Record<string, EnquiryDetail | 'loading' | 'error'>
  >({});

  protected readonly filteredEnquiryCards = computed(() => {
    const q = this.enquirySearch().trim().toLowerCase();
    const cards = this.openEnquiryCards();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.reference.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.contact.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        c.stageLabel.toLowerCase().includes(q),
    );
  });

  protected readonly selectedEnquiryCard = computed(() => {
    const id = this.header().enquiryId;
    if (!id) return null;
    return this.openEnquiryCards().find((c) => c.id === id) ?? null;
  });

  protected readonly hoveredEnquiryPreview = computed(() => {
    const id = this.hoveredEnquiryId() || this.header().enquiryId;
    if (!id) return null;
    const card = this.openEnquiryCards().find((c) => c.id === id) ?? null;
    const cached = this.enquiryPreviewCache()[id];
    const detail = cached && cached !== 'loading' && cached !== 'error' ? cached : null;
    if (!card && !detail) return null;
    const band = detail?.band ?? card?.band;
    const score = detail?.score ?? card?.score;
    return {
      id,
      loading: cached === 'loading',
      reference: detail?.reference || card?.reference || '',
      title: detail?.title || card?.title || '',
      stageLabel: detail?.stageName || card?.stageLabel || detail?.stage || '',
      pipelineName: detail?.pipelineName || '',
      contact: detail?.contact || card?.contact || '',
      company: detail?.company || card?.company || '',
      owner: detail?.owner || card?.owner || 'Unassigned',
      valueInPaise: detail?.valueInPaise ?? card?.valueInPaise,
      daysInStage: detail?.daysInStage ?? card?.daysInStage ?? 0,
      expectedCloseDate: detail?.expectedCloseDate,
      requirement: detail?.requirement?.trim() || '',
      score,
      band,
      timeline: detail?.timeline ?? [],
      quotations: detail?.quotations ?? [],
    };
  });
  protected readonly initialContact = signal<PickerOption | null>(null);
  /** The customer of the chosen enquiry, so parts are priced for them before the quotation is saved. */
  private readonly enquiryContactId = signal<string | null>(null);
  /** Full details + timeline history of the selected/linked enquiry. */
  protected readonly enquiryDetail = signal<EnquiryDetail | null>(null);
  protected readonly enquiryLoading = signal(false);
  protected readonly enquiryPanelOpen = signal(true);
  private enquiryLoadSeq = 0;
  /** Edit page: who the quotation is for, as a name. */
  protected readonly customerLabel = signal<string>('');

  // ---- Manual quotation for an account ---------------------------------------
  protected readonly manualFor = signal<ManualFor>('contact');
  protected readonly accountTerm = signal('');
  protected readonly accountResults = signal<{ id: string; name: string; place: string }[]>([]);
  protected readonly account = signal<{ id: string; name: string } | null>(null);
  /** The chosen account's people; the quotation is addressed to one of them. */
  protected readonly accountPeople = signal<ContactDto[]>([]);
  protected readonly accountPeopleLoading = signal(false);
  private accountTimer: ReturnType<typeof setTimeout> | undefined;
  private accountSeq = 0;

  // ---- Lines ---------------------------------------------------------------
  protected readonly lists = signal<PriceListDto[]>([]);
  protected readonly listId = signal('');
  protected readonly rows = signal<QuoteRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly dirty = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly locked = computed(() => isQuotationLocked(this.quote()?.state));
  protected readonly readOnly = computed(
    () => this.locked() || (this.isNew() ? !this.canCreate() : !this.canUpdate()),
  );
  protected readonly issuedBefore = computed(() => {
    const s = this.quote()?.state;
    return s === QuotationState.Issued || s === QuotationState.Revised;
  });
  protected readonly stateChip = computed(() => {
    const s = this.quote()?.state;
    return s == null ? null : STATE_LABEL[s];
  });

  /** The GST percent for lines that have no rate of their own, as typed. */
  protected readonly quoteRatePct = signal('18');
  protected readonly taxRate = computed(() =>
    Math.min(3000, Math.max(0, Math.round((Number(this.quoteRatePct()) || 0) * 100))),
  );
  /** GST is not charged on billing in a foreign currency: no GST column, rate or rows, and the tax is nil. */
  protected readonly taxFree = computed(() => this.quoteCurrency() !== 'INR');
  /** The typed prices include GST, so GST is not shown (rupees only). Saved with the quotation. */
  protected readonly pricesIncludeGst = signal(false);
  protected readonly showGst = computed(() => !this.taxFree() && !this.pricesIncludeGst());
  protected readonly totals = computed(() =>
    totalsOf(this.rows(), this.taxRate(), this.taxFree(), this.pricesIncludeGst()),
  );
  protected readonly wordsOfTotal = computed(() =>
    amountInWords(this.totals().totalPaise, this.quoteCurrency()),
  );

  // ---- Where to pay, and the terms -------------------------------------------------
  private readonly billingApi = inject(BillingDocumentSettingsService);
  /** Printed on the quotation: the workspace's defaults to begin with, then whatever is written here. */
  protected readonly bankDetails = signal('');
  protected readonly terms = signal('');
  private readonly billingDefaultsLoaded = signal(false);
  private readonly billingEdited = signal(false);

  protected setBankDetails(value: string): void {
    this.bankDetails.set(value);
    this.billingEdited.set(true);
    this.dirty.set(true);
  }

  protected setTerms(value: string): void {
    this.terms.set(value);
    this.billingEdited.set(true);
    this.dirty.set(true);
  }

  /** A new quotation begins with the workspace's bank details and quotation terms. */
  private async loadBillingDefaults(): Promise<void> {
    try {
      const s = await firstValueFrom(this.billingApi.get({ skipHandleError: true }));
      if (!this.isNew() || this.billingEdited()) return;
      this.bankDetails.set(s.bankDetailsText ?? '');
      this.terms.set(s.quotationTerms ?? '');
      this.billingDefaultsLoaded.set(true);
    } catch {
      // Without them the server applies the same defaults when the quotation is saved.
    }
  }

  // ---- Catalogue picker ----------------------------------------------------
  protected readonly term = signal('');
  protected readonly matches = signal<CatalogueMatchDto[]>([]);
  protected readonly searching = signal(false);
  protected readonly pickerOpen = signal(false);
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private searchSeq = 0;
  private nextKey = 1;

  // ---- Issue ---------------------------------------------------------------
  protected readonly canIssue = computed(
    () => this.canIssuePolicy() && !this.readOnly() && canIssueState(this.quote()?.state),
  );
  protected readonly validDays = signal('30');
  protected readonly issueSendWa = signal(true);
  protected readonly issueSendEmail = signal(false);
  protected readonly issueTemplateId = signal('');
  protected readonly extraEmails = signal('');
  /** Who it can go to: the quotation's contact first, then the other people of their account. */
  protected readonly recipients = signal<QuoteRecipient[]>([]);
  protected readonly recipientsLoading = signal(false);
  protected readonly sendTo = signal<string[]>([]);
  private recipientsSeq = 0;
  /** The quotation's contact: saved, or as chosen on the new page. */
  private readonly primaryContactId = computed(() => {
    const saved = this.quote()?.contactId;
    if (saved) return saved;
    const h = this.header();
    return (h.mode === 'manual' ? h.contactId : this.enquiryContactId()) || '';
  });
  private readonly issueChoice = computed(() => ({
    validDays: this.validDays(),
    whatsApp: this.issueSendWa(),
    email: this.issueSendEmail(),
    to: this.sendTo(),
    extraEmails: this.extraEmails(),
    templateId: this.issueTemplateId(),
  }));
  /** The customer and the people of their account: whose earlier quotations the history beside the form shows. */
  protected readonly historyContactIds = computed(() => {
    const ids = this.recipients().map((r) => r.id);
    const own = this.primaryContactId();
    return own && !ids.includes(own) ? [own, ...ids] : ids;
  });
  /** Ticked people the chosen channels cannot reach, to say so before issuing. */
  protected readonly unreachable = computed(() =>
    unreachable(this.issueChoice(), this.recipients()),
  );
  /** Approved templates for when the customer's 24-hour window is closed (name, reference and total fill the variables). */
  protected readonly issueTemplates = computed(() =>
    this.templateStore.all().filter((t) => t.status === 'approved' && t.variableCount <= 3),
  );

  // ---- Reprice (saved quotations only) -------------------------------------
  protected readonly reprice = signal<RepriceResultDto | null>(null);
  protected readonly repricing = signal(false);
  protected readonly changedLines = computed(() =>
    (this.reprice()?.lines ?? []).filter((l) => l.changed),
  );

  protected readonly Source = QuotePriceSource;

  protected readonly title = computed(() => {
    const q = this.quote();
    if (!q) return 'New quotation';
    return this.readOnly() ? `Quotation ${q.reference ?? ''}` : `Edit ${q.reference ?? ''}`;
  });

  constructor() {
    void this.loadBillingDefaults();
    // Whoever the quotation is for, the people it can be sent to follow: them, and the rest of their account.
    effect(() => {
      const id = this.primaryContactId();
      untracked(() => void this.loadRecipients(id));
    });
  }

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');
    try {
      const lists = await this.api.priceLists();
      this.lists.set(lists);
      if (id) {
        this.isNew.set(false);
        const loaded = await this.api.get(id);
        this.load(loaded);
        void this.loadCustomerLabel();
        if (loaded.enquiryId) void this.loadEnquiryDetails(loaded.enquiryId);
      } else {
        this.startNew();
      }
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The quotation could not be opened.'));
    } finally {
      this.loading.set(false);
    }
  }

  private startNew(): void {
    const q = this.route.snapshot.queryParamMap;
    const accountId = q.get('account');
    if (accountId) {
      this.header.set({ mode: 'manual', enquiryId: '', contactId: '', title: '' });
      this.manualFor.set('account');
      void this.chooseAccount({ id: accountId, name: q.get('name') || 'Selected account' });
      return;
    }
    const contactId = q.get('contact');
    if (contactId) {
      this.initialContact.set({ id: contactId, label: q.get('name') || 'Selected customer' });
      this.header.set({ mode: 'manual', enquiryId: '', contactId, title: '' });
      // "Send quote for this spare" from a ticket's diagnosis: the spare is the first line, priced when the quote is.
      const part = q.get('part');
      if (part) {
        this.rows.set([
          { ...blankRow(this.nextKey++), partNumber: part, description: q.get('partName') || '' },
        ]);
      }
      return;
    }
    const enquiryId = q.get('enquiry') ?? '';
    this.header.set({ mode: 'enquiry', enquiryId, contactId: '', title: '' });
    if (enquiryId) void this.loadEnquiryDetails(enquiryId);
  }

  private load(quote: QuotationDto): void {
    this.bankDetails.set(quote.bankDetails ?? '');
    this.terms.set(quote.termsAndConditions ?? '');
    this.pricesIncludeGst.set(!!quote.pricesIncludeGst);
    this.billingEdited.set(false);
    this.currency.set(quote.currency ?? '');
    this.quote.set(quote);
    this.listId.set(quote.priceListId ?? '');
    this.quoteRatePct.set(String((quote.taxRateBasisPoints ?? 1800) / 100));
    this.rows.set(
      [...(quote.lines ?? [])]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((l) => rowFromLine(l, this.nextKey++)),
    );
    this.dirty.set(false);
    this.reprice.set(null);
    void this.attachSpas();
  }

  // ---- Special prices ------------------------------------------------------------

  /** Saved lines priced from a special price: fetch the agreement line for the chip, checks and margin. */
  private async attachSpas(): Promise<void> {
    if (!this.canSpa()) return;
    for (const r of this.rows().filter((x) => x.spaLineId && !x.spa)) {
      try {
        const options = await firstValueFrom(
          this.spaApi.findForLine({
            ...this.context(),
            partNumber: r.partNumber,
            quantity: Number(r.quantity) || 1,
            listPriceInPaise: r.listPaise,
          }),
        );
        const spa = options.find((o) => o.spaLineId === r.spaLineId) ?? null;
        this.rows.update((rows) => rows.map((x) => (x.key === r.key ? { ...x, spa } : x)));
      } catch {
        // The line still shows it is on a special price; issuing checks it.
      }
    }
  }

  protected async openSpa(r: QuoteRow): Promise<void> {
    if (this.spaPickerFor() === r.key) {
      this.spaPickerFor.set(null);
      return;
    }
    try {
      const options = await firstValueFrom(
        this.spaApi.findForLine({
          ...this.context(),
          partNumber: r.partNumber.trim(),
          quantity: Number(r.quantity) || 1,
          listPriceInPaise: r.listPaise,
        }),
      );
      if (!options.length) {
        this.toasts.info(
          `No approved special price covers ${r.partNumber.trim()} for this customer.`,
        );
        return;
      }
      this.spaOptions.set(options);
      this.spaPickerFor.set(r.key);
    } catch (e) {
      this.toasts.error(readApiError(e, 'The special prices could not be looked up.'));
    }
  }

  protected pickSpa(r: QuoteRow, o: SpaOptionDto): void {
    this.rows.update((rows) =>
      rows.map((x) =>
        x.key !== r.key
          ? x
          : {
              ...x,
              spaLineId: o.spaLineId,
              spa: o,
              price:
                o.suggestedUnitPriceInPaise != null
                  ? String(o.suggestedUnitPriceInPaise / 100)
                  : x.price,
              discount: o.suggestedUnitPriceInPaise != null ? '0' : x.discount,
              fromList: false,
              keep: false,
              source: QuotePriceSource.Spa,
              priceListId: null,
              listName: null,
            },
      ),
    );
    this.spaPickerFor.set(null);
    this.dirty.set(true);
  }

  protected clearSpa(r: QuoteRow): void {
    this.rows.update((rows) =>
      rows.map((x) =>
        x.key === r.key ? { ...x, spaLineId: null, spa: null, source: QuotePriceSource.Manual } : x,
      ),
    );
    this.dirty.set(true);
  }

  protected spaIssues(r: QuoteRow): SpaLineFindings | null {
    return r.spa ? spaFindings(r, r.spa, Number(this.validDays()) || null) : null;
  }

  protected spaMargin(r: QuoteRow): { before: number; after: number } | null {
    return r.spa ? spaMargins(r, r.spa) : null;
  }

  protected spaDay(iso: string | null | undefined): string {
    return iso
      ? new Intl.DateTimeFormat('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Kolkata',
        }).format(new Date(iso))
      : '';
  }

  private async loadCustomerLabel(): Promise<void> {
    const q = this.quote();
    const enquiry = this.store.openEnquiryOptions().find((o) => o.id === q?.enquiryId);
    if (enquiry) this.customerLabel.set(enquiry.label);
    if (!q?.contactId) return;
    try {
      const c = await firstValueFrom(this.contactsApi.get(q.contactId));
      const who = [c.displayName ?? c.waId, c.companyName].filter(Boolean).join(' — ');
      this.customerLabel.set(enquiry ? `${who} · ${enquiry.label}` : who);
    } catch {
      // The page works without the name.
    }
  }

  private async loadEnquiryDetails(enquiryId: string): Promise<void> {
    const seq = ++this.enquiryLoadSeq;
    const existing = this.enquiryPreviewCache()[enquiryId];
    if (existing && existing !== 'loading' && existing !== 'error') {
      this.enquiryDetail.set(existing);
      if (this.isNew()) this.enquiryContactId.set(existing.contactId ?? null);
      this.prefillFromEnquiry(existing);
      this.enquiryLoading.set(false);
      return;
    }
    this.enquiryLoading.set(true);
    this.enquiryDetail.set(null);
    if (this.isNew()) this.enquiryContactId.set(null);
    try {
      const detail = await this.store.loadEnquiry(enquiryId);
      this.enquiryPreviewCache.update((prev) => ({ ...prev, [enquiryId]: detail }));
      if (seq !== this.enquiryLoadSeq) return;
      if (this.isNew() && this.header().enquiryId !== enquiryId) return;
      this.enquiryDetail.set(detail);
      if (this.isNew()) this.enquiryContactId.set(detail.contactId ?? null);
      this.prefillFromEnquiry(detail);
    } catch {
      // Parts are then priced without the customer's own list.
    } finally {
      if (seq === this.enquiryLoadSeq) this.enquiryLoading.set(false);
    }
  }

  /**
   * A new quotation made from an enquiry starts with the products the customer asked for as its lines, priced from the list where a
   * part number allows. It never overwrites lines the person has already worked on.
   */
  private prefillFromEnquiry(detail: EnquiryDetail): void {
    const items = detail.items ?? [];
    if (!this.isNew() || items.length === 0 || this.dirty()) return;
    const current = this.rows();
    const untouched = current.length === 0 || current.every((r) => this.fromEnquiryKeys.has(r.key));
    if (!untouched) return;
    const rows = quoteRowsFromItems(items, this.nextKey);
    this.nextKey += rows.length;
    this.fromEnquiryKeys = new Set(rows.map((r) => r.key));
    this.rows.set(rows);
    for (const r of rows) if (r.partNumber.trim()) void this.useListPrice(r);
  }

  /** Lines that came from the enquiry and have not been edited: a different enquiry may replace them. */
  private fromEnquiryKeys = new Set<number>();

  protected toggleEnquiryDropdown(): void {
    const next = !this.enquiryDropdownOpen();
    this.enquiryDropdownOpen.set(next);
    if (next) {
      this.enquirySearch.set('');
      const initial = this.header().enquiryId || this.openEnquiryCards()[0]?.id || null;
      this.previewEnquiryOption(initial);
    }
  }

  protected closeEnquiryDropdown(): void {
    this.enquiryDropdownOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.enquiryDropdownOpen()) return;
    const picker = this.hostEl.nativeElement.querySelector('.qf-enq-picker');
    if (picker && !picker.contains(event.target as Node)) {
      this.enquiryDropdownOpen.set(false);
    }
  }

  protected previewEnquiryOption(enquiryId: string | null): void {
    this.hoveredEnquiryId.set(enquiryId);
    if (!enquiryId) return;
    const cached = this.enquiryPreviewCache()[enquiryId];
    if (!cached) {
      this.enquiryPreviewCache.update((prev) => ({ ...prev, [enquiryId]: 'loading' }));
      void this.store
        .loadEnquiry(enquiryId)
        .then((detail) => {
          this.enquiryPreviewCache.update((prev) => ({ ...prev, [enquiryId]: detail }));
        })
        .catch(() => {
          this.enquiryPreviewCache.update((prev) => ({ ...prev, [enquiryId]: 'error' }));
        });
    }
  }

  protected pickEnquiry(id: string): void {
    this.enquiryDropdownOpen.set(false);
    this.hoveredEnquiryId.set(id);
    this.setEnquiry(id);
  }

  protected enqWhen(iso?: string, withTime = false): string {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  }

  protected enqBandTone(band?: string): ChipTone {
    return band === 'hot' ? 'bad' : band === 'warm' ? 'amber' : 'neutral';
  }

  protected enqQuoteTone(state: string): ChipTone {
    return state === 'won'
      ? 'good'
      : state === 'lost'
        ? 'bad'
        : state === 'expired'
          ? 'warn'
          : state === 'issued' || state === 'revised'
            ? 'amber'
            : 'neutral';
  }

  /** Whose prices parts are looked up at. */
  private context(): QuoteContext {
    const q = this.quote();
    if (q?.id) return { quotationId: q.id };
    const h = this.header();
    const contactId = h.mode === 'manual' ? h.contactId : this.enquiryContactId();
    return { contactId: contactId || null, currency: this.currency() || null };
  }

  // ---- Header edits ----------------------------------------------------------

  protected setMode(mode: QuoteFor): void {
    this.header.update((h) => ({ ...h, mode }));
    this.matches.set([]);
    this.error.set(null);
    this.dirty.set(true);
    if (mode !== 'enquiry') {
      this.enquiryLoadSeq++;
      this.enquiryDetail.set(null);
      this.enquiryLoading.set(false);
    } else if (this.header().enquiryId) {
      void this.loadEnquiryDetails(this.header().enquiryId);
    }
  }

  protected setEnquiry(id: string): void {
    this.header.update((h) => ({ ...h, enquiryId: id }));
    this.matches.set([]);
    this.error.set(null);
    this.dirty.set(true);
    if (id) {
      this.enquiryPanelOpen.set(true);
      void this.loadEnquiryDetails(id);
    } else {
      this.enquiryLoadSeq++;
      this.enquiryDetail.set(null);
      this.enquiryLoading.set(false);
    }
  }

  protected onContactPicked(option: PickerOption | null): void {
    this.header.update((h) => ({ ...h, contactId: option?.id ?? '' }));
    this.matches.set([]);
    this.error.set(null);
    this.dirty.set(true);
  }

  protected setManualFor(value: ManualFor): void {
    this.manualFor.set(value);
    this.header.update((h) => ({ ...h, contactId: '' }));
    this.initialContact.set(null);
    this.account.set(null);
    this.accountPeople.set([]);
    this.matches.set([]);
    this.error.set(null);
  }

  protected onAccountTerm(value: string): void {
    this.accountTerm.set(value);
    clearTimeout(this.accountTimer);
    if (value.trim().length < 2) {
      this.accountResults.set([]);
      return;
    }
    this.accountTimer = setTimeout(() => void this.searchAccounts(value.trim()), 250);
  }

  private async searchAccounts(term: string): Promise<void> {
    const seq = ++this.accountSeq;
    try {
      const page = await firstValueFrom(
        this.accountsApi.getList({ filter: term, skipCount: 0, maxResultCount: 8 }),
      );
      if (seq !== this.accountSeq) return;
      this.accountResults.set(
        (page.items ?? []).map((a) => ({
          id: a.id!,
          name: a.name ?? '',
          place: [a.city, a.state].filter(Boolean).join(', '),
        })),
      );
    } catch {
      if (seq === this.accountSeq) this.accountResults.set([]);
    }
  }

  protected async chooseAccount(a: { id: string; name: string }): Promise<void> {
    this.account.set(a);
    this.accountResults.set([]);
    this.accountTerm.set('');
    this.accountPeople.set([]);
    this.header.update((h) => ({ ...h, contactId: '' }));
    this.dirty.set(true);
    this.accountPeopleLoading.set(true);
    try {
      const people = await this.peopleOf(a.id);
      if (this.account()?.id !== a.id) return;
      this.accountPeople.set(people);
      // Addressed to the first of them until someone else is picked.
      if (people[0]?.id) this.setAddressee(people[0].id);
    } catch {
      this.error.set('The people of this account could not be loaded.');
    } finally {
      this.accountPeopleLoading.set(false);
    }
  }

  protected clearAccount(): void {
    this.account.set(null);
    this.accountPeople.set([]);
    this.header.update((h) => ({ ...h, contactId: '' }));
  }

  protected setAddressee(contactId: string): void {
    this.header.update((h) => ({ ...h, contactId }));
    this.matches.set([]);
    this.error.set(null);
    this.dirty.set(true);
  }

  protected personName(c: ContactDto): string {
    return personName(c);
  }

  private async peopleOf(accountId: string): Promise<ContactDto[]> {
    const page = await firstValueFrom(
      this.contactsApi.getList({ accountId, skipCount: 0, maxResultCount: 100 }),
    );
    return page.items ?? [];
  }

  /** The quotation's contact, then everyone else on their account, each ticked or not to receive it. */
  private async loadRecipients(contactId: string): Promise<void> {
    const seq = ++this.recipientsSeq;
    if (!contactId) {
      this.recipients.set([]);
      this.sendTo.set(contactId ? [contactId] : []);
      return;
    }
    this.recipientsLoading.set(true);
    try {
      const own = await firstValueFrom(this.contactsApi.get(contactId));
      const others = own.accountId
        ? (await this.peopleOf(own.accountId)).filter((c) => c.id !== own.id)
        : [];
      if (seq !== this.recipientsSeq) return;
      this.recipients.set(
        [own, ...others].map((c) => ({
          id: c.id!,
          name: personName(c),
          waId: c.waId || null,
          email: c.emailAddress || null,
        })),
      );
      this.sendTo.set([own.id!]);
      // Email is the way to reach them when they have an address and no WhatsApp number.
      if (own.emailAddress && !own.waId) {
        this.issueSendEmail.set(true);
        this.issueSendWa.set(false);
      }
    } catch {
      if (seq === this.recipientsSeq) {
        this.recipients.set([]);
        this.sendTo.set([contactId]);
      }
    } finally {
      if (seq === this.recipientsSeq) this.recipientsLoading.set(false);
    }
  }

  protected toggleRecipient(id: string, on: boolean): void {
    this.sendTo.update((ids) => (on ? [...new Set([...ids, id])] : ids.filter((x) => x !== id)));
  }

  protected setTitle(value: string): void {
    this.header.update((h) => ({ ...h, title: value }));
    this.dirty.set(true);
  }

  // ---- Display helpers -------------------------------------------------------

  protected money(paise: number): string {
    return formatMoney(paise, this.quoteCurrency());
  }

  /** New quotations only: a saved one keeps the currency, and the rate, it was made with. */
  protected setCurrency(code: string): void {
    if (code === this.currency()) return;
    this.currency.set(code);
    this.dirty.set(true);
    if (this.rows().length > 0) {
      this.toasts.warning(
        'Prices already added were not converted. Check each line, or add the parts again.',
        'Quotation',
      );
    }
  }
  protected lineTotal(r: QuoteRow): number {
    return lineTotalPaise(r);
  }
  protected unpriced(r: QuoteRow): boolean {
    return isUnpriced(r);
  }
  protected below(r: QuoteRow): boolean {
    return belowMinimum(r);
  }
  protected discountedBy(r: QuoteRow): number {
    return belowListPaise(r);
  }
  protected ratePct(basisPoints: number): string {
    return String(basisPoints / 100);
  }

  protected listLabel(l: PriceListDto): string {
    const scope = [l.region, l.distributorTier].filter(Boolean).join(' · ');
    return scope ? `${l.name} (${scope})` : (l.name ?? '');
  }

  protected sourceLabel(r: QuoteRow): string {
    if (r.spaLineId) return `Special price${r.spa ? ' · ' + r.spa.reference : ''}`;
    if (!r.fromList) return 'Typed';
    return r.source === QuotePriceSource.PriceList
      ? `Price list${r.listName ? ' · ' + r.listName : ''}`
      : 'Catalogue';
  }

  protected setQuoteRate(value: string): void {
    this.quoteRatePct.set(value);
    this.dirty.set(true);
  }

  protected setListId(id: string): void {
    this.listId.set(id);
    this.matches.set([]);
    this.dirty.set(true);
    this.reprice.set(null);
  }

  // ---- Line edits ------------------------------------------------------------

  protected edit(key: number, field: keyof QuoteRow, value: string): void {
    this.rows.update((rows) =>
      rows.map((r) => {
        if (r.key !== key) return r;
        const next = { ...r, [field]: value } as QuoteRow;
        // A price typed over a list price is a manual price from then on, and so is a part that was swapped.
        if (field === 'price' || field === 'partNumber') {
          next.fromList = false;
          next.keep = false;
          next.source = QuotePriceSource.Manual;
          next.priceListId = null;
          next.listName = null;
          if (field === 'partNumber') {
            next.listPaise = null;
            next.moq = 0;
            // A special price is for one part: another part drops it.
            next.spaLineId = null;
            next.spa = null;
          }
        }
        return next;
      }),
    );
    this.dirty.set(true);
  }

  /** Typing a part name: a description still empty (or still the old name) follows it. */
  protected setPartName(key: number, value: string): void {
    this.rows.update((rows) =>
      rows.map((r) => {
        if (r.key !== key) return r;
        const followed = !r.description.trim() || r.description === (r.partName ?? '');
        return { ...r, partName: value, description: followed ? value : r.description };
      }),
    );
    this.dirty.set(true);
  }

  /** A catalogue item picked on a line: fills the part and prices it from the price list that fits. */
  protected async pickForRow(r: QuoteRow, p: ProductDto): Promise<void> {
    const name = p.name?.trim() ?? '';
    this.rows.update((rows) =>
      rows.map((x) =>
        x.key !== r.key
          ? x
          : {
              ...x,
              partName: name,
              partNumber: p.partNumber?.trim() ?? '',
              description: p.description?.trim() || name,
              unit: p.unit?.trim() || x.unit,
              tax:
                x.tax === '' && p.taxRateBasisPoints != null
                  ? String(p.taxRateBasisPoints / 100)
                  : x.tax,
              spaLineId: null,
              spa: null,
            },
      ),
    );
    this.dirty.set(true);
    const updated = this.rows().find((x) => x.key === r.key);
    if (updated?.partNumber.trim()) await this.useListPrice(updated);
  }

  protected remove(key: number): void {
    this.rows.update((rows) => rows.filter((r) => r.key !== key));
    this.dirty.set(true);
  }

  protected addBlank(): void {
    this.rows.update((rows) => [...rows, blankRow(this.nextKey++)]);
    this.dirty.set(true);
  }

  /** Puts a typed-over line back on the list price. */
  protected async useListPrice(r: QuoteRow): Promise<void> {
    if (!r.partNumber.trim()) return;
    try {
      const priced = await this.api.resolve(
        this.context(),
        this.listId() || null,
        r.partNumber.trim(),
        Number(r.quantity) || 1,
      );
      if (!priced.found) {
        this.error.set(
          `${r.partNumber} is not in a price list or the catalogue: price it by hand.`,
        );
        return;
      }
      this.error.set(null);
      this.rows.update((rows) =>
        rows.map((x) =>
          x.key !== r.key
            ? x
            : {
                ...x,
                price: String((priced.unitPriceInPaise ?? 0) / 100),
                unit: priced.unit ?? x.unit,
                fromList: true,
                keep: false,
                source: priced.source ?? QuotePriceSource.Catalogue,
                priceListId: priced.priceListId ?? null,
                listName: priced.priceListName ?? null,
                tax:
                  x.tax === '' && priced.taxRateBasisPoints != null
                    ? String(priced.taxRateBasisPoints / 100)
                    : x.tax,
                listPaise: priced.unitPriceInPaise ?? null,
                moq: priced.minimumOrderQuantity ?? 0,
              },
        ),
      );
      this.dirty.set(true);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The price could not be looked up.'));
    }
  }

  // ---- Picker ------------------------------------------------------------------

  protected onTerm(value: string): void {
    this.term.set(value);
    this.pickerOpen.set(true);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.search(), 200);
  }

  protected openPicker(): void {
    this.pickerOpen.set(true);
    if (!this.matches().length) void this.search();
  }

  protected closePickerSoon(): void {
    // Late enough for a click on a match to land first.
    setTimeout(() => this.pickerOpen.set(false), 150);
  }

  private async search(): Promise<void> {
    const seq = ++this.searchSeq;
    this.searching.set(true);
    try {
      const found = await this.api.search(
        this.context(),
        this.listId() || null,
        this.term().trim() || null,
      );
      if (seq === this.searchSeq) this.matches.set(found);
    } catch {
      if (seq === this.searchSeq) this.matches.set([]);
    } finally {
      if (seq === this.searchSeq) this.searching.set(false);
    }
  }

  protected pick(m: CatalogueMatchDto): void {
    this.rows.update((rows) => [...rows, rowFromMatch(m, this.nextKey++)]);
    this.dirty.set(true);
    this.term.set('');
    this.pickerOpen.set(false);
  }

  // ---- Save and issue ----------------------------------------------------------

  protected async save(issue: boolean): Promise<void> {
    const header = this.isNew() ? this.header() : null;
    const message =
      this.accountProblem() ??
      validateQuotation(header, this.rows(), issue) ??
      (issue ? validateIssue(this.issueChoice(), this.recipients()) : null);
    if (message) {
      this.error.set(message);
      this.toasts.warning(message, 'Quotation');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    let saved = this.quote();
    try {
      const body = quotationPayload(
        header,
        saved?.enquiryId ?? null,
        this.listId(),
        this.taxRate(),
        this.rows(),
        saved?.id ? null : this.currency() || null,
        // New: the defaults (or what was written over them). Saved: only if edited, else left as they are.
        saved?.id
          ? this.billingEdited()
            ? this.bankDetails()
            : null
          : this.billingEdited() || this.billingDefaultsLoaded()
            ? this.bankDetails()
            : null,
        saved?.id
          ? this.billingEdited()
            ? this.terms()
            : null
          : this.billingEdited() || this.billingDefaultsLoaded()
            ? this.terms()
            : null,
        this.taxFree() ? false : this.pricesIncludeGst(),
      );
      if (!saved?.id) {
        saved = await this.api.create(body);
      } else if (this.dirty()) {
        saved = await this.api.update(saved.id, body);
      }
      this.load(saved!);
    } catch (e: unknown) {
      this.fail(readApiError(e, 'The quotation could not be saved.'));
      return;
    }

    if (!issue) {
      this.toasts.success(`${saved!.reference} saved.`);
      this.done();
      return;
    }

    try {
      const days = Number(this.validDays().trim());
      const issueInput = {
        validUntilUtc: new Date(Date.now() + days * 86_400_000).toISOString(),
        sendOnWhatsApp: this.issueSendWa(),
        templateId: this.issueSendWa() && this.issueTemplateId() ? this.issueTemplateId() : null,
        sendByEmail: this.issueSendEmail(),
        recipientContactIds: this.sendTo().length ? this.sendTo() : null,
        extraEmails: this.issueSendEmail() ? parseEmails(this.extraEmails()) : null,
      };
      let result;
      try {
        result = await this.store.issueQuote(saved!.id!, issueInput);
      } catch (e: unknown) {
        // A special price that ends before the quote, or more than is left on it: the issuer decides.
        const code = (e as { error?: { error?: { code?: string } } })?.error?.error?.code;
        if (code !== 'AutoReach:SpaQuoteWarnings') throw e;
        const ok = await this.dialogs.confirm({
          title: 'Issue with these special-price warnings?',
          message: readApiError(e, ''),
          confirmText: 'Issue anyway',
        });
        if (!ok) {
          this.isNew.set(false);
          this.saving.set(false);
          return;
        }
        result = await this.store.issueQuote(saved!.id!, {
          ...issueInput,
          acceptSpaWarnings: true,
        });
      }
      const notes = [result.note, result.emailNote].filter((n): n is string => !!n);
      const text = [`${saved!.reference} issued.`, ...notes].join(' ');
      const allWent =
        (!this.issueSendWa() || result.sent !== false) &&
        (!this.issueSendEmail() || result.emailSent !== false);
      if (allWent) this.toasts.success(text);
      else this.toasts.warning(text, 'Quotation');
      this.done();
    } catch (e: unknown) {
      // Saved but not issued: stay on the saved quotation so trying again does not make a second one.
      this.isNew.set(false);
      if (!this.route.snapshot.paramMap.get('id')) {
        void this.router.navigate(['/quotations', saved!.id, 'edit'], { replaceUrl: true });
      }
      this.fail(`Saved, but not issued: ${readApiError(e, 'the quotation could not be issued.')}`);
    }
  }

  /** A manual quotation for an account is addressed to one of its people, so it needs one. */
  private accountProblem(): string | null {
    if (!this.isNew() || this.header().mode !== 'manual' || this.manualFor() !== 'account') {
      return null;
    }
    if (!this.account()) return 'Pick the account this quotation is for.';
    if (!this.header().contactId) {
      return this.accountPeople().length
        ? 'Pick who at the account it is addressed to.'
        : 'This account has no people yet. Add a contact to it in Accounts, or quote a contact instead.';
    }
    return null;
  }

  private fail(message: string): void {
    this.error.set(message);
    this.toasts.error(message, 'Quotation');
    this.saving.set(false);
  }

  private done(): void {
    this.saving.set(false);
    this.dirty.set(false);
    this.store.reloadQuotes();
    void this.router.navigateByUrl(this.origin.returnUrl('/quotations'));
  }

  protected readonly downloading = signal(false);
  /** The look picked for this download; null is the workspace's own choice (Settings → Document templates). */
  protected readonly pdfLook = signal<PrintTemplate | null>(rememberedLook());
  protected readonly pdfLooks = [
    { value: PrintTemplate.Classic, label: 'Classic' },
    { value: PrintTemplate.Modern, label: 'Modern' },
    { value: PrintTemplate.Compact, label: 'Compact' },
  ];

  protected setPdfLook(value: string): void {
    const look = value === '' ? null : (Number(value) as PrintTemplate);
    this.pdfLook.set(look);
    rememberLook(look);
  }

  /** The saved quotation's document: a draft as last saved, an issued one as it was sent. */
  protected async downloadPdf(): Promise<void> {
    const q = this.quote();
    if (!q?.id) return;
    this.downloading.set(true);
    try {
      await this.store.downloadQuote(q.id, q.reference ?? '', this.pdfLook());
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The PDF could not be made.'), 'Quotation');
    } finally {
      this.downloading.set(false);
    }
  }

  protected async previewReprice(): Promise<void> {
    const id = this.quote()?.id;
    if (!id) return;
    this.repricing.set(true);
    this.error.set(null);
    try {
      this.reprice.set(await this.api.reprice(id, { keepManualPrices: true, apply: false }));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The prices could not be checked.'));
    } finally {
      this.repricing.set(false);
    }
  }

  protected async applyReprice(): Promise<void> {
    const id = this.quote()?.id;
    if (!id) return;
    this.repricing.set(true);
    this.error.set(null);
    try {
      await this.api.reprice(id, { keepManualPrices: true, apply: true });
      this.load(await this.api.get(id));
      this.store.reloadQuotes();
      this.toasts.success('Lines updated to today’s prices.');
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The prices could not be updated.'));
    } finally {
      this.repricing.set(false);
    }
  }

  protected async cancel(): Promise<void> {
    if (
      this.dirty() &&
      !this.readOnly() &&
      !(await this.dialogs.confirm({
        title: 'Discard your changes?',
        message: 'The changes to this quotation have not been saved.',
        confirmText: 'Discard',
        cancelText: 'Keep editing',
        tone: 'danger',
      }))
    )
      return;
    void this.router.navigateByUrl(this.origin.returnUrl('/quotations'));
  }
}
