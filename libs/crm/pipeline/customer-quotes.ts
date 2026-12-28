import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { QuotationService } from '@autoreach/api/pipeline/quotation.service';
import type { QuotationLineDto } from '@autoreach/api/pipeline/models';
import { PipelineStore, Quotation } from '@autoreach/core/services/pipeline.service';
import { formatMoney } from '@autoreach/core/util/money';
import { ArChip, ArState } from '@autoreach/ui';
import type { ChipTone } from '@autoreach/ui/chip';
import { customerQuotes, historySummary } from './customer-quotes.logic';

const TONE: Record<Quotation['state'], ChipTone> = {
  draft: 'neutral',
  issued: 'amber',
  revised: 'amber',
  won: 'good',
  lost: 'bad',
  expired: 'warn',
};

/**
 * Everything quoted to this customer before, shown beside a new quotation: each earlier quotation with its state, date and total,
 * opening to its lines (what was quoted, how many, at what price) so the new one can be priced in the light of them.
 */
@Component({
  selector: 'ar-customer-quotes',
  imports: [ArState, ArChip, DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="cq__title">
      Quotation history
      @if (quotes().length) {
        <span class="cq__count">{{ quotes().length }}</span>
      }
    </h3>
    @if (!contactIds().length) {
      <p class="cq__muted">Choose the customer to see what has been quoted to them before.</p>
    } @else if (!quotes().length) {
      <p class="cq__muted">Nothing has been quoted to this customer before.</p>
    } @else {
      <p class="cq__sum">
        {{ summary().won }} won · {{ summary().open }} open · {{ summary().lost }} lost or expired
      </p>
      <ul class="cq__list">
        @for (q of quotes(); track q.id) {
          <li class="cq__item">
            <button
              type="button"
              class="cq__head"
              [attr.aria-expanded]="openId() === q.id"
              (click)="toggle(q)"
            >
              <span class="cq__ref" translate="no"
                >{{ q.reference }}{{ q.revision ? ' · rev ' + q.revision : '' }}</span
              >
              <ar-chip [tone]="tone(q)">{{ q.state }}</ar-chip>
              <span class="cq__when">{{
                q.issuedAt ? (q.issuedAt | date: 'dd MMM yyyy') : 'not issued'
              }}</span>
              <span class="cq__total">{{ money(q) }}</span>
            </button>
            @if (openId() === q.id) {
              <div class="cq__body">
                @if (loading()) {
                  <ar-state [loading]="true" what="" />
                } @else if (failed()) {
                  <p class="cq__muted">The lines could not be loaded.</p>
                } @else {
                  <table class="cq__lines">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th class="num">Qty</th>
                        <th class="num">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (l of lines(); track l.id) {
                        <tr>
                          <td translate="no">{{ l.partNumber || l.description }}</td>
                          <td class="num">{{ l.quantity }} {{ l.unit }}</td>
                          <td class="num">{{ price(q, l) }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                }
                <a class="cq__open" [routerLink]="['/quotations', q.id, 'edit']"
                  >Open this quotation</a
                >
              </div>
            }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .cq__title {
      margin: 0 0 var(--ar-space-1h);
      font-size: var(--ar-fs-md);
      font-weight: 700;
    }
    .cq__count {
      margin-left: var(--ar-space-1h);
      padding: 1px var(--ar-space-2);
      border-radius: var(--ar-radius-chip);
      background: var(--ar-bg-50);
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .cq__muted,
    .cq__sum {
      margin: 0 0 var(--ar-space-2);
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-sm);
    }
    .cq__list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: var(--ar-space-1h);
    }
    .cq__item {
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      background: var(--ar-white);
    }
    .cq__head {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: var(--ar-space-0h) var(--ar-space-2);
      width: 100%;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border: 0;
      background: none;
      text-align: left;
      cursor: pointer;
    }
    .cq__ref {
      font-weight: 600;
      font-size: var(--ar-fs-sm);
    }
    .cq__when {
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .cq__total {
      justify-self: end;
      font-weight: 600;
      font-size: var(--ar-fs-sm);
    }
    .cq__body {
      padding: 0 var(--ar-space-2h) var(--ar-space-2h);
    }
    .cq__lines {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--ar-fs-xs);
    }
    .cq__lines th,
    .cq__lines td {
      padding: var(--ar-space-1) var(--ar-space-1);
      border-bottom: 1px solid var(--ar-line-200);
      text-align: left;
    }
    .cq__lines .num {
      text-align: right;
    }
    .cq__open {
      display: inline-block;
      margin-top: var(--ar-space-2);
      font-size: var(--ar-fs-xs);
    }
  `,
})
export class ArCustomerQuotes {
  private readonly store = inject(PipelineStore);
  private readonly api = inject(QuotationService);

  /** The customer and the other people of their account. */
  readonly contactIds = input<readonly string[]>([]);
  /** The quotation being edited, left out of the history. */
  readonly currentId = input<string | null>(null);

  protected readonly quotes = computed(() =>
    customerQuotes(this.store.quotes(), this.contactIds(), this.currentId()),
  );
  protected readonly summary = computed(() => historySummary(this.quotes()));

  protected readonly openId = signal<string | null>(null);
  protected readonly lines = signal<QuotationLineDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  protected tone(q: Quotation): ChipTone {
    return TONE[q.state];
  }

  protected money(q: Quotation): string {
    return formatMoney(q.totalInPaise, q.currency);
  }

  protected price(q: Quotation, l: QuotationLineDto): string {
    return formatMoney(l.unitPriceInPaise ?? 0, q.currency);
  }

  /** Opens one quotation to its lines (loaded when asked for), or closes it. */
  protected async toggle(q: Quotation): Promise<void> {
    if (this.openId() === q.id) {
      this.openId.set(null);
      return;
    }
    this.openId.set(q.id);
    this.lines.set([]);
    this.failed.set(false);
    this.loading.set(true);
    try {
      const full = await firstValueFrom(this.api.get(q.id));
      if (this.openId() !== q.id) return;
      this.lines.set([...(full.lines ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch {
      if (this.openId() === q.id) this.failed.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
