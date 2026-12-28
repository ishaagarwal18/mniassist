import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  InventoryService,
  StockLocationDto,
  TransferOrderDto,
  TransferOrderState,
} from '@autoreach/api/inventory/inventory.service';
import { ProductService } from '@autoreach/api/library/product.service';
import { ArButton, ArChip, ArDialog, ArBanner, ArState } from '@autoreach/ui';
import { qty } from './stock-logic';

interface DraftLine {
  productId: string;
  partNumber: string;
  name: string;
  quantity: string;
}

const STATE_LABEL: Record<TransferOrderState, string> = {
  Requested: 'Requested',
  InTransit: 'In transit',
  Received: 'Received',
  Cancelled: 'Cancelled',
};

/**
 * Stock moved between locations in two steps. A transfer order is asked for, dispatched (the stock leaves the source and is held in
 * transit) and received (it goes into the destination). What does not arrive goes back to the source, so nothing is lost on the way.
 * The quick Move on the stock page is still there for a same-site move.
 */
@Component({
  selector: 'ar-stock-transfers',
  imports: [ArBanner, ArState, ArTopbar, ArButton, ArChip, ArDialog, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Stock transfers"
      subtitle="Stock on its way between locations"
      help="Ask for stock to be moved, dispatch it when it leaves (it is then held in transit) and receive it where it arrives. Anything short goes back to the source."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
      @if (canManage()) {
        <button ar-button type="button" variant="primary" icon="plus" (click)="openCreate()">
          New transfer
        </button>
      }
    </ar-topbar>

    <div class="tr ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (notice(); as n) {
        <p class="tr__ok" role="status">{{ n }}</p>
      }
      <ar-state
        [loading]="loading()"
        [error]="!!loadError()"
        [errorTitle]="loadError()"
        what="transfers"
        [empty]="!orders().length"
        emptyTitle="No transfers yet."
        emptyHint="Use New transfer to move stock between locations with a dispatch and a receipt."
        (retry)="reload()"
      >
        @for (o of orders(); track o.id) {
          <section class="order">
            <header>
              <b class="ar-mono">{{ o.number }}</b>
              <ar-chip [tone]="tone(o.state)">{{ label(o.state) }}</ar-chip>
              <span class="route">{{ o.fromLocationName }} → {{ o.toLocationName }}</span>
              <span class="when"
                >{{ day(o.createdAtUtc)
                }}{{ o.expectedOn ? ' · expected ' + day(o.expectedOn) : '' }}</span
              >
            </header>
            @if (o.note) {
              <p class="note">{{ o.note }}</p>
            }
            <table aria-label="Lines of {{ o.number }}">
              <thead>
                <tr>
                  <th>Part</th>
                  <th class="num">Quantity</th>
                  <th class="num">Received</th>
                  <th>Numbers sent</th>
                </tr>
              </thead>
              <tbody>
                @for (l of o.lines; track l.id) {
                  <tr>
                    <td>
                      <b class="ar-mono">{{ l.partNumber }}</b> {{ l.description }}
                    </td>
                    <td class="num">{{ n(l.quantity) }}</td>
                    <td class="num">
                      @if (o.state === 'Received') {
                        {{ n(l.receivedQuantity) }}
                      } @else {
                        —
                      }
                    </td>
                    <td>{{ l.lots.join(', ') }}</td>
                  </tr>
                }
              </tbody>
            </table>
            @if (canManage()) {
              <div class="acts">
                @if (o.state === 'Requested') {
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="dispatch(o)"
                  >
                    Dispatch
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="cancel(o)"
                  >
                    Cancel
                  </button>
                }
                @if (o.state === 'InTransit') {
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="openReceive(o)"
                  >
                    Receive
                  </button>
                }
              </div>
            }
          </section>
        }
      </ar-state>
    </div>

    @if (creating()) {
      <ar-dialog title="New transfer" (dismiss)="creating.set(false)">
        <div class="pair">
          <label class="ar-field" for="tr-from">
            <span class="ar-field__label">From</span>
            <select
              id="tr-from"
              class="ar-field__input"
              [value]="from()"
              (change)="from.set($any($event.target).value)"
            >
              <option value="" [selected]="!from()">Choose…</option>
              @for (l of locations(); track l.id) {
                <option [value]="l.id" [selected]="l.id === from()">{{ l.name }}</option>
              }
            </select>
          </label>
          <label class="ar-field" for="tr-to">
            <span class="ar-field__label">To</span>
            <select
              id="tr-to"
              class="ar-field__input"
              [value]="to()"
              (change)="to.set($any($event.target).value)"
            >
              <option value="" [selected]="!to()">Choose…</option>
              @for (l of locations(); track l.id) {
                <option [value]="l.id" [selected]="l.id === to()">{{ l.name }}</option>
              }
            </select>
          </label>
        </div>
        <label class="ar-field" for="tr-due">
          <span class="ar-field__label">Expected to arrive (optional)</span>
          <input
            id="tr-due"
            type="date"
            class="ar-field__input"
            [value]="expected()"
            (input)="expected.set($any($event.target).value)"
          />
        </label>
        <label class="ar-field" for="tr-note">
          <span class="ar-field__label">Note (optional)</span>
          <input
            id="tr-note"
            class="ar-field__input"
            [value]="note()"
            (input)="note.set($any($event.target).value)"
          />
        </label>
        @for (l of lines(); track l.productId; let i = $index) {
          <div class="line">
            <span
              ><b class="ar-mono">{{ l.partNumber }}</b> {{ l.name }}</span
            >
            <input
              class="ar-field__input"
              inputmode="decimal"
              [attr.aria-label]="'Quantity of ' + l.partNumber"
              [value]="l.quantity"
              (input)="setQuantity(i, $any($event.target).value)"
            />
            <button ar-button type="button" variant="ghost" (click)="removeLine(i)">Remove</button>
          </div>
        }
        <label class="ar-field" for="tr-part">
          <span class="ar-field__label">Add a part</span>
          <input
            id="tr-part"
            class="ar-field__input"
            placeholder="Search the catalogue by part number or name"
            [value]="query()"
            (input)="find($any($event.target).value)"
          />
        </label>
        @if (found().length) {
          <ul class="pick">
            @for (p of found(); track p.productId) {
              <li>
                <button type="button" class="act" (click)="addLine(p)">
                  <b class="ar-mono">{{ p.partNumber }}</b> {{ p.name }}
                </button>
              </li>
            }
          </ul>
        }
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="creating.set(false)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="create()">
            {{ busy() ? 'Saving…' : 'Create' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (receiving(); as r) {
      <ar-dialog [title]="'Receive ' + r.number" (dismiss)="receiving.set(null)">
        <p class="tr__hint">
          Enter what arrived at {{ r.toLocationName }}. Anything short goes back to
          {{ r.fromLocationName }}.
        </p>
        @for (l of r.lines; track l.id) {
          <div class="line">
            <span
              ><b class="ar-mono">{{ l.partNumber }}</b> sent {{ n(l.quantity) }}</span
            >
            <input
              class="ar-field__input"
              inputmode="decimal"
              [attr.aria-label]="'Received of ' + l.partNumber"
              [value]="arrived()[l.id]"
              (input)="setArrived(l.id, $any($event.target).value)"
            />
          </div>
        }
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="receiving.set(null)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="receive()">
            {{ busy() ? 'Saving…' : 'Receive' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .tr {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .order {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .order header {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .route {
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .when,
    .note,
    .tr__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    th,
    td {
      padding: var(--ar-space-1h) var(--ar-space-2);
      text-align: left;
      border-bottom: 1px solid var(--ar-line-200);
    }
    .num {
      text-align: right;
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
    .pair {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: var(--ar-space-2h);
    }
    .line {
      display: grid;
      grid-template-columns: 1fr 120px auto;
      gap: var(--ar-space-2);
      align-items: center;
    }
    .pick {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .act {
      background: none;
      border: 0;
      padding: var(--ar-space-1) 0;
      cursor: pointer;
      text-align: left;
      font: inherit;
    }
    .tr__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArStockTransfers {
  private readonly api = inject(InventoryService);
  private readonly productsApi = inject(ProductService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);

  protected readonly orders = signal<TransferOrderDto[]>([]);
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly creating = signal(false);
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly note = signal('');
  protected readonly expected = signal('');
  protected readonly lines = signal<DraftLine[]>([]);
  protected readonly query = signal('');
  protected readonly found = signal<Omit<DraftLine, 'quantity'>[]>([]);
  private findTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly receiving = signal<TransferOrderDto | null>(null);
  protected readonly arrived = signal<Record<string, string>>({});

  protected readonly openCount = computed(
    () => this.orders().filter((o) => o.state === 'Requested' || o.state === 'InTransit').length,
  );

  constructor() {
    void this.load();
  }

  protected n(value: number): string {
    return qty(value);
  }

  protected label(s: TransferOrderState): string {
    return STATE_LABEL[s] ?? s;
  }

  protected tone(s: TransferOrderState): 'neutral' | 'warn' | 'good' | 'bad' {
    return s === 'InTransit'
      ? 'warn'
      : s === 'Received'
        ? 'good'
        : s === 'Cancelled'
          ? 'bad'
          : 'neutral';
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  protected reload(): void {
    this.loading.set(true);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loadError.set(null);
    try {
      const [orders, locations] = await Promise.all([
        firstValueFrom(this.api.getTransferOrders(false)),
        firstValueFrom(this.api.getLocations()),
      ]);
      this.orders.set(orders);
      this.locations.set(locations.filter((l) => l.isActive));
    } catch (e: unknown) {
      this.loadError.set(readApiError(e, 'Could not load the transfers.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected openCreate(): void {
    this.dialogError.set(null);
    this.from.set('');
    this.to.set('');
    this.note.set('');
    this.expected.set('');
    this.lines.set([]);
    this.query.set('');
    this.found.set([]);
    this.creating.set(true);
  }

  protected find(text: string): void {
    this.query.set(text);
    if (this.findTimer) clearTimeout(this.findTimer);
    if (text.trim().length < 2) {
      this.found.set([]);
      return;
    }
    this.findTimer = setTimeout(async () => {
      try {
        const page = await firstValueFrom(
          this.productsApi.getList({ filter: text.trim(), activeOnly: true, maxResultCount: 10 }),
        );
        this.found.set(
          (page.items ?? []).map((p) => ({
            productId: p.id!,
            partNumber: p.partNumber ?? '',
            name: p.name ?? '',
          })),
        );
      } catch {
        this.found.set([]);
      }
    }, 250);
  }

  protected addLine(p: Omit<DraftLine, 'quantity'>): void {
    if (!this.lines().some((l) => l.productId === p.productId)) {
      this.lines.update((ls) => [...ls, { ...p, quantity: '1' }]);
    }
    this.query.set('');
    this.found.set([]);
  }

  protected setQuantity(i: number, value: string): void {
    this.lines.update((ls) => ls.map((l, k) => (k === i ? { ...l, quantity: value } : l)));
  }

  protected removeLine(i: number): void {
    this.lines.update((ls) => ls.filter((_, k) => k !== i));
  }

  protected async create(): Promise<void> {
    if (!this.from() || !this.to() || this.from() === this.to()) {
      this.dialogError.set('Choose two different locations.');
      return;
    }
    const lines = this.lines().map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity.trim().replace(/,/g, '')),
    }));
    if (!lines.length || lines.some((l) => !(l.quantity > 0))) {
      this.dialogError.set('Add at least one part, each with a quantity above zero.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const order = await firstValueFrom(
        this.api.createTransferOrder({
          fromLocationId: this.from(),
          toLocationId: this.to(),
          note: this.note().trim() || null,
          expectedOn: this.expected() || null,
          lines,
        }),
      );
      this.creating.set(false);
      this.notice.set(`${order.number} created. Dispatch it when the stock leaves.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The transfer could not be created.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async dispatch(o: TransferOrderDto): Promise<void> {
    await this.act(`${o.number} dispatched: the stock is in transit.`, () =>
      firstValueFrom(this.api.dispatchTransferOrder(o.id)),
    );
  }

  protected async cancel(o: TransferOrderDto): Promise<void> {
    await this.act(`${o.number} cancelled.`, () =>
      firstValueFrom(this.api.cancelTransferOrder(o.id)),
    );
  }

  protected openReceive(o: TransferOrderDto): void {
    this.dialogError.set(null);
    this.arrived.set(Object.fromEntries(o.lines.map((l) => [l.id, String(l.quantity)])));
    this.receiving.set(o);
  }

  protected setArrived(lineId: string, value: string): void {
    this.arrived.update((a) => ({ ...a, [lineId]: value }));
  }

  protected async receive(): Promise<void> {
    const o = this.receiving();
    if (!o) return;
    const lines = o.lines.map((l) => ({
      lineId: l.id,
      receivedQuantity: Number((this.arrived()[l.id] ?? '').trim().replace(/,/g, '')),
    }));
    if (
      lines.some((l, i) => !(l.receivedQuantity >= 0) || l.receivedQuantity > o.lines[i].quantity)
    ) {
      this.dialogError.set('Each line arrived between zero and what was sent.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(this.api.receiveTransferOrder(o.id, { lines }));
      this.receiving.set(null);
      this.notice.set(`${o.number} received.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The transfer could not be received.'));
    } finally {
      this.busy.set(false);
    }
  }

  private async act(done: string, run: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await run();
      this.notice.set(done);
      await this.load();
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'That could not be done.'));
    } finally {
      this.busy.set(false);
    }
  }
}
