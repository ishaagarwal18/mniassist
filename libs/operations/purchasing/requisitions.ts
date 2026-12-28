import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { InventoryService, StockLocationDto } from '@autoreach/api/inventory/inventory.service';
import { PurchasingService, SupplierDto } from '@autoreach/api/inventory/purchasing.service';
import {
  ProcurementService,
  RequisitionDto,
  RequisitionState,
} from '@autoreach/api/inventory/procurement.service';
import { ProductService } from '@autoreach/api/library/product.service';
import { ArButton, ArChip, ArDialog } from '@autoreach/ui';

interface DraftLine {
  productId: string;
  partNumber: string;
  name: string;
  quantity: string;
}

type Decision = { requisition: RequisitionDto; approve: boolean };

/**
 * Requests to buy parts. Raised by hand or from the reorder suggestions, approved by someone with the purchase-approval permission,
 * then turned into a draft purchase order with the supplier you choose.
 */
@Component({
  selector: 'ar-requisitions',
  imports: [ArTopbar, ArButton, ArChip, ArDialog, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Purchase requisitions"
      subtitle="Requests to buy, before they become orders"
      help="Ask for parts to be bought, by hand or from the reorder suggestions. An approver accepts or rejects it; an accepted one is turned into a draft purchase order with the supplier you pick."
    >
      <a ar-button variant="ghost" routerLink="/purchasing">Back to purchasing</a>
      @if (canManage()) {
        <button
          ar-button
          type="button"
          variant="ghost"
          [disabled]="busy()"
          (click)="fromSuggestions()"
        >
          From reorder suggestions
        </button>
        <button ar-button type="button" variant="primary" icon="plus" (click)="openCreate()">
          New requisition
        </button>
      }
    </ar-topbar>

    <div class="rq ar-scroll">
      @if (error(); as e) {
        <p class="rq__err" role="alert">{{ e }}</p>
      }
      @if (notice(); as n) {
        <p class="rq__ok" role="status">{{ n }}</p>
      }
      <div class="rq__filter">
        <label class="rq__radio" for="rq-wait">
          <input
            id="rq-wait"
            type="radio"
            name="rq-f"
            [checked]="showing() === 'Pending'"
            (change)="showing.set('Pending')"
          />
          Waiting
        </label>
        <label class="rq__radio" for="rq-appr">
          <input
            id="rq-appr"
            type="radio"
            name="rq-f"
            [checked]="showing() === 'Approved'"
            (change)="showing.set('Approved')"
          />
          Approved
        </label>
        <label class="rq__radio" for="rq-all">
          <input
            id="rq-all"
            type="radio"
            name="rq-f"
            [checked]="showing() === ''"
            (change)="showing.set('')"
          />
          All
        </label>
      </div>
      @for (r of items(); track r.id) {
        <section class="req">
          <header>
            <b class="ar-mono">{{ r.number }}</b>
            <ar-chip [tone]="tone(r.state)">{{ r.state }}</ar-chip>
            <span>into {{ r.locationName }}</span>
            <span class="when"
              >{{ day(r.createdAtUtc)
              }}{{ r.neededOn ? ' · needed by ' + day(r.neededOn) : '' }}</span
            >
          </header>
          @if (r.note) {
            <p class="when">{{ r.note }}</p>
          }
          <table [attr.aria-label]="'Lines of ' + r.number">
            <thead>
              <tr>
                <th>Part</th>
                <th class="num">Quantity</th>
                <th>Usual supplier</th>
              </tr>
            </thead>
            <tbody>
              @for (l of r.lines; track l.id) {
                <tr>
                  <td>
                    <b class="ar-mono">{{ l.partNumber }}</b> {{ l.description }}
                  </td>
                  <td class="num">{{ l.quantity }}</td>
                  <td>{{ l.supplierName ?? '' }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (r.decisionNote) {
            <p class="when">Decision note: {{ r.decisionNote }}</p>
          }
          <div class="acts">
            @if (r.state === 'Pending' && canApprove()) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="decide(r, true)"
              >
                Approve
              </button>
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="decide(r, false)"
              >
                Reject
              </button>
            }
            @if (r.state === 'Approved' && canManage()) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="openConvert(r)"
              >
                Turn into an order
              </button>
            }
            @if ((r.state === 'Pending' || r.state === 'Approved') && canManage()) {
              <button
                ar-button
                type="button"
                variant="ghost"
                [disabled]="busy()"
                (click)="cancel(r)"
              >
                Cancel
              </button>
            }
          </div>
        </section>
      } @empty {
        <p class="rq__hint">
          Nothing here. Use New requisition, or From reorder suggestions to list what is below its
          minimum.
        </p>
      }
    </div>

    @if (creating()) {
      <ar-dialog title="New requisition" (dismiss)="creating.set(false)">
        <label class="ar-field" for="rq-loc">
          <span class="ar-field__label">Wanted at</span>
          <select
            id="rq-loc"
            class="ar-field__input"
            [value]="location()"
            (change)="location.set($any($event.target).value)"
          >
            <option value="" [selected]="!location()">The default location</option>
            @for (l of locations(); track l.id) {
              <option [value]="l.id" [selected]="l.id === location()">{{ l.name }}</option>
            }
          </select>
        </label>
        <label class="ar-field" for="rq-note">
          <span class="ar-field__label">Note (optional)</span>
          <input
            id="rq-note"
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
        <label class="ar-field" for="rq-part">
          <span class="ar-field__label">Add a part</span>
          <input
            id="rq-part"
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
          <p class="rq__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="creating.set(false)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="create()">
            {{ busy() ? 'Saving…' : 'Ask for approval' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (deciding(); as d) {
      <ar-dialog
        [title]="(d.approve ? 'Approve ' : 'Reject ') + d.requisition.number"
        (dismiss)="deciding.set(null)"
      >
        <label class="ar-field" for="rq-dnote">
          <span class="ar-field__label">Note (optional)</span>
          <input
            id="rq-dnote"
            class="ar-field__input"
            [value]="decisionNote()"
            (input)="decisionNote.set($any($event.target).value)"
          />
        </label>
        @if (dialogError(); as e) {
          <p class="rq__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="deciding.set(null)">
            Cancel
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy()"
            (click)="confirmDecision()"
          >
            {{ busy() ? 'Saving…' : d.approve ? 'Approve' : 'Reject' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (converting(); as c) {
      <ar-dialog [title]="'Turn ' + c.number + ' into an order'" (dismiss)="converting.set(null)">
        <p class="rq__hint">
          A draft purchase order is made for the supplier below, with each part at its last cost.
          Check the prices on the order before sending it.
        </p>
        <label class="ar-field" for="rq-sup">
          <span class="ar-field__label">Supplier</span>
          <select
            id="rq-sup"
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
        @if (dialogError(); as e) {
          <p class="rq__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="converting.set(null)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="convert()">
            {{ busy() ? 'Saving…' : 'Make the order' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .rq {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .rq__filter {
      display: flex;
      gap: var(--ar-space-4);
    }
    .rq__radio {
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .req {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .req header {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .when,
    .rq__hint {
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
    .rq__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .rq__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArRequisitions {
  private readonly api = inject(ProcurementService);
  private readonly stockApi = inject(InventoryService);
  private readonly purchasingApi = inject(PurchasingService);
  private readonly productsApi = inject(ProductService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);
  protected readonly canApprove = grantedPolicy(
    'AutoReach.Inventory.ApprovePurchases',
    this.permissions,
  );

  protected readonly all = signal<RequisitionDto[]>([]);
  protected readonly showing = signal<RequisitionState | ''>('Pending');
  protected readonly items = computed(() =>
    this.all().filter((r) => !this.showing() || r.state === this.showing()),
  );
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly suppliers = signal<SupplierDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly creating = signal(false);
  protected readonly location = signal('');
  protected readonly note = signal('');
  protected readonly lines = signal<DraftLine[]>([]);
  protected readonly query = signal('');
  protected readonly found = signal<Omit<DraftLine, 'quantity'>[]>([]);
  private findTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly deciding = signal<Decision | null>(null);
  protected readonly decisionNote = signal('');
  protected readonly converting = signal<RequisitionDto | null>(null);
  protected readonly supplier = signal('');

  constructor() {
    void this.load();
  }

  protected tone(s: RequisitionState): 'neutral' | 'warn' | 'good' | 'bad' {
    return s === 'Pending'
      ? 'warn'
      : s === 'Approved' || s === 'Converted'
        ? 'good'
        : s === 'Rejected'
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

  private async load(): Promise<void> {
    try {
      const [all, locations, suppliers] = await Promise.all([
        firstValueFrom(this.api.getRequisitions()),
        firstValueFrom(this.stockApi.getLocations()),
        firstValueFrom(this.purchasingApi.getSuppliers(true)),
      ]);
      this.all.set(all);
      this.locations.set(locations.filter((l) => l.isActive));
      this.suppliers.set(suppliers);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the requisitions.'));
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

  protected async fromSuggestions(): Promise<void> {
    await this.act('A requisition was made from the reorder suggestions.', () =>
      firstValueFrom(this.api.createRequisitionFromSuggestions({})),
    );
  }

  protected async cancel(r: RequisitionDto): Promise<void> {
    await this.act(`${r.number} cancelled.`, () =>
      firstValueFrom(this.api.cancelRequisition(r.id)),
    );
  }

  protected openCreate(): void {
    this.dialogError.set(null);
    this.location.set('');
    this.note.set('');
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
      const made = await firstValueFrom(
        this.api.createRequisition({
          locationId: this.location() || null,
          note: this.note().trim() || null,
          lines,
        }),
      );
      this.creating.set(false);
      this.notice.set(`${made.number} is waiting for approval.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The requisition could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected decide(requisition: RequisitionDto, approve: boolean): void {
    this.dialogError.set(null);
    this.decisionNote.set('');
    this.deciding.set({ requisition, approve });
  }

  protected async confirmDecision(): Promise<void> {
    const d = this.deciding();
    if (!d) return;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const note = this.decisionNote().trim() || null;
      await firstValueFrom(
        d.approve
          ? this.api.approveRequisition(d.requisition.id, note)
          : this.api.rejectRequisition(d.requisition.id, note),
      );
      this.deciding.set(null);
      this.notice.set(`${d.requisition.number} ${d.approve ? 'approved' : 'rejected'}.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'That could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected openConvert(r: RequisitionDto): void {
    this.dialogError.set(null);
    this.supplier.set(r.lines.find((l) => l.supplierId)?.supplierId ?? '');
    this.converting.set(r);
  }

  protected async convert(): Promise<void> {
    const r = this.converting();
    if (!r) return;
    if (!this.supplier()) {
      this.dialogError.set('Choose the supplier to order from.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      await firstValueFrom(this.api.convertRequisition(r.id, this.supplier()));
      this.converting.set(null);
      this.notice.set(
        `${r.number} is now a draft purchase order. Open Purchasing to check the prices and send it.`,
      );
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The order could not be made.'));
    } finally {
      this.busy.set(false);
    }
  }
}
