import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { rupees } from '@autoreach/core/util/rupees';
import { ArTopbar } from '@autoreach/layout/topbar';
import { InventoryService, StockLocationDto } from '@autoreach/api/inventory/inventory.service';
import { PurchasingService, SupplierDto } from '@autoreach/api/inventory/purchasing.service';
import {
  ProcurementService,
  VendorReturnDto,
  VendorReturnState,
} from '@autoreach/api/inventory/procurement.service';
import { ProductService } from '@autoreach/api/library/product.service';
import { ArButton, ArChip, ArDialog } from '@autoreach/ui';

interface DraftLine {
  productId: string;
  partNumber: string;
  name: string;
  quantity: string;
  lot: string;
}

/**
 * Goods sent back to a supplier. List what is going back and why; shipping takes it out of stock (a part kept by batch or serial
 * number names the number) and, with ledger posting on, reverses the receipt.
 */
@Component({
  selector: 'ar-vendor-returns',
  imports: [ArTopbar, ArButton, ArChip, ArDialog, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Returns to suppliers"
      subtitle="Goods going back"
      help="List what is being sent back and why. Shipping the return takes the goods out of stock."
    >
      <a ar-button variant="ghost" routerLink="/purchasing">Back to purchasing</a>
      @if (canManage()) {
        <button ar-button type="button" variant="primary" icon="plus" (click)="openCreate()">
          New return
        </button>
      }
    </ar-topbar>

    <div class="vr ar-scroll">
      @if (error(); as e) {
        <p class="vr__err" role="alert">{{ e }}</p>
      }
      @if (notice(); as n) {
        <p class="vr__ok" role="status">{{ n }}</p>
      }
      @for (r of returns(); track r.id) {
        <section class="ret">
          <header>
            <b class="ar-mono">{{ r.number }}</b>
            <ar-chip [tone]="tone(r.state)">{{ r.state }}</ar-chip>
            <span>to {{ r.supplierName }} from {{ r.locationName }}</span>
            <span class="when">{{ day(r.createdAtUtc) }} · {{ money(r.valueInPaise) }}</span>
          </header>
          <p class="when">{{ r.reason }}</p>
          <table [attr.aria-label]="'Lines of ' + r.number">
            <thead>
              <tr>
                <th>Part</th>
                <th class="num">Quantity</th>
                <th class="num">Cost each</th>
                <th>Number</th>
              </tr>
            </thead>
            <tbody>
              @for (l of r.lines; track l.id) {
                <tr>
                  <td>
                    <b class="ar-mono">{{ l.partNumber }}</b> {{ l.description }}
                  </td>
                  <td class="num">{{ l.quantity }}</td>
                  <td class="num">{{ money(l.unitCostInPaise) }}</td>
                  <td>{{ l.lotNumber ?? '' }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (r.state === 'Draft' && canManage()) {
            <div class="acts">
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="ship(r)"
              >
                Ship and take out of stock
              </button>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="cancel(r)"
              >
                Cancel
              </button>
            </div>
          }
        </section>
      } @empty {
        <p class="vr__hint">
          No returns yet. Use New return to list goods going back to a supplier.
        </p>
      }
    </div>

    @if (creating()) {
      <ar-dialog title="New return to a supplier" (dismiss)="creating.set(false)">
        <div class="pair">
          <label class="ar-field" for="vr-sup">
            <span class="ar-field__label">Supplier</span>
            <select
              id="vr-sup"
              class="ar-field__input"
              [value]="supplier()"
              (change)="supplier.set($any($event.target).value)"
            >
              <option value="" [selected]="!supplier()">Choose…</option>
              @for (s of suppliers(); track s.id) {
                <option [value]="s.id" [selected]="s.id === supplier()">{{ s.name }}</option>
              }
            </select>
          </label>
          <label class="ar-field" for="vr-loc">
            <span class="ar-field__label">Taken from</span>
            <select
              id="vr-loc"
              class="ar-field__input"
              [value]="location()"
              (change)="location.set($any($event.target).value)"
            >
              <option value="" [selected]="!location()">Choose…</option>
              @for (l of locations(); track l.id) {
                <option [value]="l.id" [selected]="l.id === location()">{{ l.name }}</option>
              }
            </select>
          </label>
        </div>
        <label class="ar-field" for="vr-why">
          <span class="ar-field__label">Why it is going back</span>
          <input
            id="vr-why"
            class="ar-field__input"
            [value]="reason()"
            (input)="reason.set($any($event.target).value)"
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
              (input)="setField(i, 'quantity', $any($event.target).value)"
            />
            <input
              class="ar-field__input"
              placeholder="Batch or serial no."
              [attr.aria-label]="'Batch or serial of ' + l.partNumber"
              [value]="l.lot"
              (input)="setField(i, 'lot', $any($event.target).value)"
            />
            <button ar-button type="button" variant="ghost" (click)="removeLine(i)">Remove</button>
          </div>
        }
        <label class="ar-field" for="vr-part">
          <span class="ar-field__label">Add a part</span>
          <input
            id="vr-part"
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
          <p class="vr__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="creating.set(false)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="create()">
            {{ busy() ? 'Saving…' : 'Save return' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .vr {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .ret {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .ret header {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .when,
    .vr__hint {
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
      grid-template-columns: 1fr 100px 160px auto;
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
    .vr__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .vr__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArVendorReturns {
  private readonly api = inject(ProcurementService);
  private readonly stockApi = inject(InventoryService);
  private readonly purchasingApi = inject(PurchasingService);
  private readonly productsApi = inject(ProductService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);

  protected readonly returns = signal<VendorReturnDto[]>([]);
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly suppliers = signal<SupplierDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly creating = signal(false);
  protected readonly supplier = signal('');
  protected readonly location = signal('');
  protected readonly reason = signal('');
  protected readonly lines = signal<DraftLine[]>([]);
  protected readonly query = signal('');
  protected readonly found = signal<Omit<DraftLine, 'quantity' | 'lot'>[]>([]);
  private findTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    void this.load();
  }

  protected money(paise: number): string {
    return rupees(paise);
  }

  protected tone(s: VendorReturnState): 'neutral' | 'warn' | 'good' {
    return s === 'Draft' ? 'warn' : s === 'Shipped' ? 'good' : 'neutral';
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  private async load(): Promise<void> {
    try {
      const [returns, locations, suppliers] = await Promise.all([
        firstValueFrom(this.api.getReturns()),
        firstValueFrom(this.stockApi.getLocations()),
        firstValueFrom(this.purchasingApi.getSuppliers(true)),
      ]);
      this.returns.set(returns);
      this.locations.set(locations.filter((l) => l.isActive));
      this.suppliers.set(suppliers);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the returns.'));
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

  protected async ship(r: VendorReturnDto): Promise<void> {
    await this.act(`${r.number} shipped: the goods are out of stock.`, () =>
      firstValueFrom(this.api.shipReturn(r.id)),
    );
  }

  protected async cancel(r: VendorReturnDto): Promise<void> {
    await this.act(`${r.number} cancelled.`, () => firstValueFrom(this.api.cancelReturn(r.id)));
  }

  protected openCreate(): void {
    this.dialogError.set(null);
    this.supplier.set('');
    this.location.set('');
    this.reason.set('');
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

  protected addLine(p: Omit<DraftLine, 'quantity' | 'lot'>): void {
    if (!this.lines().some((l) => l.productId === p.productId)) {
      this.lines.update((ls) => [...ls, { ...p, quantity: '1', lot: '' }]);
    }
    this.query.set('');
    this.found.set([]);
  }

  protected setField(i: number, field: 'quantity' | 'lot', value: string): void {
    this.lines.update((ls) => ls.map((l, k) => (k === i ? { ...l, [field]: value } : l)));
  }

  protected removeLine(i: number): void {
    this.lines.update((ls) => ls.filter((_, k) => k !== i));
  }

  protected async create(): Promise<void> {
    if (!this.supplier() || !this.location() || !this.reason().trim()) {
      this.dialogError.set('Choose the supplier and the location, and say why it is going back.');
      return;
    }
    const lines = this.lines().map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity.trim().replace(/,/g, '')),
      lotNumber: l.lot.trim() || null,
    }));
    if (!lines.length || lines.some((l) => !(l.quantity > 0))) {
      this.dialogError.set('Add at least one part, each with a quantity above zero.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const made = await firstValueFrom(
        this.api.createReturn({
          supplierId: this.supplier(),
          locationId: this.location(),
          reason: this.reason().trim(),
          lines,
        }),
      );
      this.creating.set(false);
      this.notice.set(`${made.number} saved. Ship it when the goods leave.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The return could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
