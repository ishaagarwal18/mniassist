import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { describeOrderSend, rememberedLook } from '@autoreach/core/util/pdf-look';
import { SpaLineCheckDto, SpaService } from '@autoreach/api/oem/oem-pricing.service';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import type { QuotationLineDto } from '@autoreach/api/pipeline/models';
import { LinePick, acceptedLinesOf, defaultPicks } from './quotation-accept.logic';
import { ArButton, ArChip, ArState } from '@autoreach/ui';

/**
 * Actions on an issued quotation: turn it into a sales order (with the customer's PO), and check its lines against
 * the OEM special-price (SPA) deals so a line priced below an SPA that doesn't cover it is caught before ordering.
 */
@Component({
  selector: 'ar-quotation-actions',
  imports: [ArState, ArButton, ArChip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../ui/work-page.scss',
  styles: `
    .qa__h {
      margin: var(--ar-space-3h) 0 var(--ar-space-1);
      font-size: var(--ar-fs-sm);
      font-weight: 700;
    }
    .qa__qty {
      width: 80px;
      text-align: right;
    }
    :host {
      display: block;
      height: auto;
      margin-top: var(--ar-space-4);
    }
  `,
  template: `
    <section class="wp__card">
      <h2 class="wp__title">Next steps</h2>

      <div class="wp__grid">
        <label class="wp__field">
          <span>Customer PO number</span>
          <input
            class="ar-field__input"
            maxlength="64"
            [value]="po()"
            (input)="po.set($any($event.target).value)"
          />
        </label>
        <label class="wp__field">
          <span>PO date</span>
          <input
            class="ar-field__input"
            type="date"
            [value]="poDate()"
            (input)="poDate.set($any($event.target).value)"
          />
        </label>
        <label class="wp__field">
          <span>Payment terms (days)</span>
          <input
            class="ar-field__input"
            type="number"
            min="0"
            [value]="terms()"
            (input)="terms.set($any($event.target).value)"
          />
        </label>
      </div>
      @if (lines().length > 1 || (lines().length === 1 && lines()[0].quantity! > 1)) {
        <h3 class="qa__h">Lines the customer accepted</h3>
        <p class="wp__muted">
          Untick a line the customer did not approve, or lower its quantity. The sales order is made
          from what is accepted.
        </p>
        <ul class="wp__list qa__lines">
          @for (l of lines(); track l.id) {
            <li class="wp__item">
              <input
                type="checkbox"
                [attr.aria-label]="'Accept ' + (l.partNumber || l.description)"
                [checked]="pick(l.id!).on"
                (change)="setOn(l.id!, $any($event.target).checked)"
              />
              <span class="wp__grow">
                <span class="wp__name" translate="no">{{ l.partNumber || l.description }}</span>
                <span class="wp__sub">{{ l.partNumber ? l.description : '' }}</span>
              </span>
              <input
                class="ar-field__input qa__qty"
                inputmode="decimal"
                [attr.aria-label]="'Quantity accepted of ' + (l.partNumber || l.description)"
                [disabled]="!pick(l.id!).on"
                [value]="pick(l.id!).qty"
                (input)="setQty(l.id!, $any($event.target).value)"
              />
              <span class="wp__sub">of {{ l.quantity }} {{ l.unit }}</span>
            </li>
          }
        </ul>
      }
      <div class="wp__actions">
        <button
          ar-button
          type="button"
          variant="primary"
          [disabled]="busy() !== null || nothingAccepted()"
          (click)="createOrder()"
        >
          {{ busy() === 'order' ? 'Creating…' : 'Create sales order' }}
        </button>
        <button
          ar-button
          type="button"
          variant="ghost"
          [disabled]="busy() !== null"
          (click)="checkSpa()"
        >
          {{ busy() === 'spa' ? 'Checking…' : 'Check against SPA deals' }}
        </button>
      </div>

      @if (spa(); as lines) {
        <ul class="wp__list u-mt-3" aria-label="SPA check">
          @for (l of lines; track l.quotationLineId + l.spaLineId) {
            <li class="wp__item">
              <span class="wp__grow">
                <span class="wp__name" translate="no">{{ l.partNumber ?? 'Line' }}</span>
                <span class="wp__sub"
                  >{{ l.message }}{{ l.spaReference ? ' · SPA ' + l.spaReference : '' }}</span
                >
              </span>
              <ar-chip [tone]="l.blocks ? 'bad' : 'good'" [dot]="true">{{
                l.blocks ? 'Blocks the order' : 'Covered'
              }}</ar-chip>
            </li>
          } @empty {
            <li class="wp__empty">
              <ar-state
                [empty]="true"
                emptyTitle="No line on this quotation matches an SPA deal."
              />
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class ArQuotationActions {
  private readonly orders = inject(SalesOrderService);
  private readonly oem = inject(SpaService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  readonly quotationId = input.required<string>();
  /** The quoted lines, so the customer's acceptance can be part of them. */
  readonly lines = input<readonly QuotationLineDto[]>([]);
  protected readonly picks = signal<Record<string, LinePick>>({});
  protected readonly nothingAccepted = computed(() => {
    const accepted = acceptedLinesOf(this.lines(), this.picks());
    return accepted !== undefined && accepted.length === 0;
  });

  constructor() {
    effect(() => this.picks.set(defaultPicks(this.lines())));
  }

  protected pick(id: string): LinePick {
    return this.picks()[id] ?? { on: true, qty: '1' };
  }

  protected setOn(id: string, on: boolean): void {
    this.picks.update((p) => ({ ...p, [id]: { ...this.pick(id), on } }));
  }

  protected setQty(id: string, qty: string): void {
    this.picks.update((p) => ({ ...p, [id]: { ...this.pick(id), qty } }));
  }
  readonly validUntilUtc = input<string | null | undefined>(null);

  protected readonly po = signal('');
  protected readonly poDate = signal('');
  protected readonly terms = signal('30');
  protected readonly busy = signal<string | null>(null);
  protected readonly spa = signal<SpaLineCheckDto[] | null>(null);

  /** The new order goes to the customer straight away (WhatsApp and email); what happened is told, and a failure never undoes the order. */
  private async sendCreated(id: string): Promise<void> {
    try {
      const r = await firstValueFrom(
        this.orders.send(
          id,
          { sendOnWhatsApp: true, sendByEmail: true, template: rememberedLook() },
          { skipHandleError: true },
        ),
      );
      const d = describeOrderSend(r);
      if (d.ok) this.toasts.success(d.text, 'Sales order sent');
      else
        this.toasts.warning(
          (d.text || 'Nothing was sent.') + ' Use Send to customer on the order to try again.',
          'Sales order',
        );
    } catch (e: unknown) {
      this.toasts.warning(
        readApiError(e, 'The order was created but could not be sent.') +
          ' Use Send to customer on the order to try again.',
        'Sales order',
      );
    }
  }

  protected async createOrder(): Promise<void> {
    this.busy.set('order');
    try {
      const days = Number(this.terms());
      const order = await firstValueFrom(
        this.orders.createFromQuotation(
          {
            quotationId: this.quotationId(),
            customerPoNumber: this.po().trim() || undefined,
            customerPoDate: this.poDate() ? new Date(this.poDate()).toISOString() : undefined,
            paymentTermsDays: Number.isFinite(days) && days >= 0 ? days : undefined,
            acceptedLines: acceptedLinesOf(this.lines(), this.picks()),
          },
          { skipHandleError: true },
        ),
      );
      this.toasts.success('Sales order created.', 'Quotation');
      if (order.id) void this.sendCreated(order.id);
      if (order.id) void this.router.navigate(['/sales/orders', order.id]);
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The sales order could not be created.'), 'Quotation');
    } finally {
      this.busy.set(null);
    }
  }

  protected async checkSpa(): Promise<void> {
    this.busy.set('spa');
    try {
      this.spa.set(
        await firstValueFrom(
          this.oem.checkQuotation(this.quotationId(), this.validUntilUtc() ?? null, {
            skipHandleError: true,
          }),
        ),
      );
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The SPA check could not run.'), 'Quotation');
    } finally {
      this.busy.set(null);
    }
  }
}
