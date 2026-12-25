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
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PickerOption } from '@autoreach/core/services/pipeline.service';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { formatMoney, minorUnits } from '@autoreach/core/util/money';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { describeOrderSend, rememberedLook } from '@autoreach/core/util/pdf-look';
import { ArTopbar } from '@autoreach/layout/topbar';
import type { ProductDto } from '@autoreach/api/library/product.service';
import { CreateSalesOrderDto, SalesOrderDto } from '@autoreach/api/sales/sales-order.models';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import { ArBanner, ArButton, ArCard, ArIcon } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { errorMessage } from '@autoreach/core/util/error-message';
import { ArCatalogueItem, CatalogueSearch } from '@autoreach/crm';
import { ArSalesCustomer, SalesCustomerChoice } from '@autoreach/crm';
import { EMPTY_PARTY, SalesParty, defaultShipIndex, shipToText } from '@autoreach/crm';
import {
  DEFAULT_TAX_BPS,
  OrderLine,
  blankLine,
  editLine,
  lineFromOrder,
  lineFromProduct,
  toOrderLines,
} from './new-sales-order.logic';

/**
 * Enterprise Create / Edit Sales Order Component.
 * Styled after the Account Form with 100% full-width layout, structured modular cards,
 * clear visual hierarchy, dynamic calculations, and accessible ERP controls.
 */
@Component({
  selector: 'ar-new-sales-order',
  imports: [
    FormsModule,
    ArTopbar,
    ArCard,
    ArBanner,
    ArButton,
    ArIcon,
    ArSalesCustomer,
    ArCatalogueItem,
    ArSelect,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-sales-order.html',
  styleUrl: './new-sales-order.scss',
})
export class ArNewSalesOrder {
  private readonly orderService = inject(SalesOrderService);
  protected readonly catalogue = inject(CatalogueSearch);
  protected readonly currencies = inject(CurrencyStore);
  private readonly toasts = inject(ToastService);

  /** The currency picked for a new order; empty is the workspace's base. A saved order keeps its own. */
  protected readonly currency = signal('');
  protected readonly orderCurrency = computed(
    () => this.editing()?.currency || this.currency() || this.currencies.baseCurrency(),
  );
  /** Orders are written in two-decimal currencies for now: the line prices are kept to paise and cents. */
  protected readonly currencyChoices = computed(() =>
    this.currencies.choices().filter((c) => minorUnits(c) === 2),
  );
  protected readonly showCurrency = computed(
    () => this.currencies.isMulti() || this.orderCurrency() !== this.currencies.baseCurrency(),
  );
  protected readonly currencySign = computed(() => this.currencies.symbol(this.orderCurrency()));

  /** The customer to start with: a contact passed from Customer 360 or a list showing one customer. */
  readonly initialCustomer = input<PickerOption | null>(null);
  /** A draft order to edit instead of making a new one. Its customer stays as it is. */
  readonly editing = input<SalesOrderDto | null>(null);
  readonly closed = output<SalesOrderDto | null>();

  protected readonly choice = signal<SalesCustomerChoice | null>(null);
  protected readonly party = signal<SalesParty>(EMPTY_PARTY);
  protected readonly billingAddress = signal('');
  protected readonly shippingAddress = signal('');
  protected readonly notes = signal('');
  protected readonly internalNotes = signal('');
  /** A new order is sent to its customer (WhatsApp and email) as soon as it is created, unless this is unticked. */
  protected readonly sendToCustomer = signal(true);
  protected readonly shipIndex = signal(-1);
  protected readonly lines = signal<OrderLine[]>([blankLine()]);

  protected readonly error = signal<string | null>(null);
  protected readonly creating = signal(false);
  protected order = {
    customerPoNumber: '',
    paymentTermsDays: 30,
    deliveryTerms: 'Ex-Works',
  };

  /** Standard supported delivery terms */
  protected readonly deliveryTermsOptions = [
    'Ex-Works',
    'FOR Destination',
    'Door Delivery',
    'FOB',
    'CIF',
  ];

  // ---- Dynamic Order Calculations ------------------------------------------------

  protected readonly itemCount = computed(
    () =>
      this.lines().filter((l) => l.partNumber.trim() || l.quantity > 0 || l.itemName.trim()).length,
  );

  protected readonly totalQuantity = computed(() =>
    this.lines().reduce((sum, l) => sum + (Number(l.quantity) || 0), 0),
  );

  protected readonly subtotal = computed(() =>
    this.lines().reduce(
      (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
      0,
    ),
  );

  /** GST is not charged on billing in a foreign currency, whatever rate a line carries. */
  protected readonly totalGst = computed(() =>
    this.orderCurrency() !== 'INR'
      ? 0
      : this.lines().reduce(
          (sum, l) =>
            sum +
            (Number(l.quantity) || 0) *
              (Number(l.unitPrice) || 0) *
              ((l.taxRateBasisPoints ?? DEFAULT_TAX_BPS) / 10000),
          0,
        ),
  );

  protected readonly grandTotal = computed(() => this.subtotal() + this.totalGst());

  protected lineTotal(l: OrderLine): number {
    return (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0);
  }

  /** An amount in the order's currency (the name is from when every order was in rupees). */
  protected formatInr(val: number): string {
    return formatMoney(Math.round((val || 0) * 100), this.orderCurrency());
  }

  /** New orders only: a saved order keeps the currency, and the rate, it was made with. */
  protected setCurrency(code: string): void {
    if (code === this.currency()) return;
    this.currency.set(code);
    if (this.lines().some((l) => Number(l.unitPrice) > 0)) {
      this.toasts.warning(
        'Prices already entered were not converted. Check each line.',
        'Sales order',
      );
    }
  }

  // ---- Customer & Address Actions -----------------------------------------------

  /** A new customer choice; a new account (or none) refills the billing and site addresses from it. */
  protected onCustomer(choice: SalesCustomerChoice): void {
    this.choice.set(choice);
    this.error.set(null);
    if (choice.party !== this.party()) {
      this.party.set(choice.party);
      this.billingAddress.set(choice.party.billingAddress);
      this.chooseShipTo(defaultShipIndex(choice.party));
    }
  }

  protected chooseShipTo(index: number): void {
    this.shipIndex.set(index);
    this.shippingAddress.set(shipToText(this.party(), index));
  }

  protected copyBillingToShipping(): void {
    this.shippingAddress.set(this.billingAddress());
    this.shipIndex.set(-1);
  }

  // ---- Items ---------------------------------------------------------------------

  protected patchLine(index: number, patch: Partial<OrderLine>): void {
    this.lines.update((ls) => ls.map((l, i) => (i === index ? editLine(l, patch) : l)));
  }

  protected addLine(): void {
    this.lines.update((ls) => [...ls, blankLine()]);
  }

  protected removeLine(index: number): void {
    this.lines.update((ls) => (ls.length > 1 ? ls.filter((_, i) => i !== index) : ls));
  }

  protected pickItem(index: number, p: ProductDto): void {
    const base = this.currencies.baseCurrency();
    const target = this.orderCurrency();
    const convert = (minor: number) =>
      base === target ? minor : this.currencies.convert(minor, base, target);
    if (base !== target && p.listPriceInPaise && convert(p.listPriceInPaise) === null) {
      this.toasts.warning(
        `No exchange rate is saved for ${target}. Enter the price by hand.`,
        'Sales order',
      );
    }
    this.lines.update((ls) => ls.map((l, i) => (i === index ? lineFromProduct(p, l, convert) : l)));
  }

  protected cancel(): void {
    this.closed.emit(null);
  }

  // ---- Save / Submit -------------------------------------------------------------

  constructor() {
    // An edit starts from the saved order.
    effect(() => {
      const o = this.editing();
      if (!o) return;
      untracked(() => {
        this.order = {
          customerPoNumber: o.customerPoNumber ?? '',
          paymentTermsDays: o.paymentTermsDays ?? 30,
          deliveryTerms: o.deliveryTerms ?? 'Ex-Works',
        };
        this.billingAddress.set(o.billingAddress ?? '');
        this.shippingAddress.set(o.shippingAddress ?? '');
        this.notes.set(o.notes ?? '');
        this.internalNotes.set(o.internalNotes ?? '');
        this.lines.set(o.lines.length ? o.lines.map(lineFromOrder) : [blankLine()]);
      });
    });
  }

  private saveEdit(o: SalesOrderDto): void {
    if (!this.order.customerPoNumber.trim()) {
      this.error.set('Enter the customer PO number.');
      return;
    }
    const lines = toOrderLines(this.lines());
    if (lines.length === 0) {
      this.error.set('Add at least one item with an item number and quantity.');
      return;
    }
    this.creating.set(true);
    this.error.set(null);
    this.orderService
      .update(o.id!, {
        customerPoNumber: this.order.customerPoNumber.trim(),
        customerPoDate: o.customerPoDate,
        paymentTermsDays: this.order.paymentTermsDays,
        deliveryTerms: this.order.deliveryTerms,
        billingAddress: this.billingAddress().trim() || undefined,
        shippingAddress: this.shippingAddress().trim() || undefined,
        expectedDeliveryDateUtc: o.expectedDeliveryDateUtc,
        discountInPaise: o.discountInPaise,
        notes: this.notes().trim() || undefined,
        internalNotes: this.internalNotes().trim() || undefined,
        lines,
      })
      .subscribe({
        next: (saved) => {
          this.creating.set(false);
          this.closed.emit(saved);
        },
        error: (e: unknown) => {
          this.creating.set(false);
          this.error.set(errorMessage(e, 'The sales order could not be saved.'));
        },
      });
  }

  protected submit(): void {
    const editing = this.editing();
    if (editing) {
      this.saveEdit(editing);
      return;
    }
    const choice = this.choice();
    const customer = choice?.customer;
    if (!customer) {
      this.error.set(
        choice?.mode !== 'contact'
          ? 'Choose the account and the contact person who placed this order.'
          : 'Pick the customer this order is for.',
      );
      return;
    }
    if (!this.order.customerPoNumber.trim()) {
      this.error.set('Enter the customer PO number.');
      return;
    }
    const lines = toOrderLines(this.lines());
    if (lines.length === 0) {
      this.error.set('Add at least one item with an item number and quantity.');
      return;
    }

    const input: CreateSalesOrderDto = {
      customerId: customer.id,
      customerAccountId: choice.accountId ?? undefined,
      customerPoNumber: this.order.customerPoNumber.trim(),
      paymentTermsDays: this.order.paymentTermsDays,
      deliveryTerms: this.order.deliveryTerms,
      billingAddress: this.billingAddress().trim() || undefined,
      shippingAddress: this.shippingAddress().trim() || undefined,
      notes: this.notes().trim() || undefined,
      internalNotes: this.internalNotes().trim() || undefined,
      discountInPaise: 0,
      currency: this.editing() ? undefined : this.currency() || undefined,
      lines,
    };

    this.creating.set(true);
    this.error.set(null);
    this.orderService.create(input).subscribe({
      next: (created) => {
        this.creating.set(false);
        if (this.sendToCustomer() && created.id) this.sendCreated(created.id);
        this.closed.emit(created);
      },
      error: (e: unknown) => {
        this.creating.set(false);
        this.error.set(errorMessage(e, 'The sales order could not be created.'));
      },
    });
  }

  /** Sends the new order's PDF to its customer; the result is told in a toast and never holds up the new order. */
  private sendCreated(id: string): void {
    this.orderService
      .send(
        id,
        { sendOnWhatsApp: true, sendByEmail: true, template: rememberedLook() },
        { skipHandleError: true },
      )
      .subscribe({
        next: (r) => {
          const d = describeOrderSend(r);
          if (d.ok) this.toasts.success(d.text, 'Sales order sent');
          else
            this.toasts.warning(
              (d.text || 'Nothing was sent.') + ' Use Send to customer on the order to try again.',
              'Sales order',
            );
        },
        error: (e: unknown) =>
          this.toasts.warning(
            errorMessage(e, 'The order was created but could not be sent.') +
              ' Use Send to customer on the order to try again.',
            'Sales order',
          ),
      });
  }
}
