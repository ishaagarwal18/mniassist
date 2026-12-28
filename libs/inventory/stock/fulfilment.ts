import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { InventoryService, StockLocationDto } from '@autoreach/api/inventory/inventory.service';
import {
  AssemblyOrderDto,
  FulfilmentService,
  PickListDto,
} from '@autoreach/api/inventory/fulfilment.service';
import { PartDetailsService } from '@autoreach/api/inventory/catalogue.service';
import { ArScanBox } from '@autoreach/ui/scan-box';
import { ArButton, ArChip, ArDialog, ArBanner, ArState } from '@autoreach/ui';
import { ArPartPicker, PickedPart } from './part-picker';

type Dialog = 'pick' | 'assembly' | null;
interface DraftLine extends PickedPart {
  quantity: string;
}

/** Pick lists (what to take from which bin for an order) and assembly orders (components in, finished part out). */
@Component({
  selector: 'ar-fulfilment',
  imports: [
    ArBanner,
    ArState,
    ArTopbar,
    ArButton,
    ArChip,
    ArDialog,
    ArPartPicker,
    ArScanBox,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Picking and assembly"
      subtitle="Outbound and build"
      help="A pick list says which bin to take each part from. An assembly order uses components to make a finished part."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
      @if (canManage()) {
        <button ar-button type="button" icon="plus" (click)="open('assembly')">New assembly</button>
        <button ar-button type="button" variant="primary" icon="plus" (click)="open('pick')">
          New pick list
        </button>
      }
    </ar-topbar>

    <div class="f ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (notice(); as n) {
        <p class="f__ok" role="status">{{ n }}</p>
      }
      <h2>Pick lists</h2>
      <ar-state
        [loading]="loading()"
        [error]="!!loadError()"
        [errorTitle]="loadError()"
        what="pick lists"
        [empty]="!picks().length"
        emptyTitle="No pick lists."
        (retry)="reload()"
      >
        @for (p of picks(); track p.id) {
          <section class="card">
            <header>
              <b class="ar-mono">{{ p.number }}</b>
              <ar-chip
                [tone]="p.state === 'Open' ? 'warn' : p.state === 'Picked' ? 'good' : 'neutral'"
                >{{ p.state }}</ar-chip
              >
              <span>{{ p.reference }} · {{ p.locationName }}</span>
            </header>
            @if (p.state === 'Open') {
              <ar-scan-box label="Scan each part as you pick it" (code)="scan(p, $event)" />
            }
            @for (l of p.lines; track l.id) {
              <p class="line">
                <b class="ar-mono">{{ l.partNumber }}</b> {{ l.description }} · {{ l.quantity }}
                @if (l.binCode) {
                  from bin {{ l.binCode }}
                }
                @if (l.short) {
                  <ar-chip tone="bad">Short</ar-chip>
                }
                @if (scanned().has(l.id)) {
                  <ar-chip tone="good">Scanned</ar-chip>
                }
                @if (l.setAsideQuantity) {
                  <ar-chip tone="neutral">{{ l.setAsideQuantity }} set aside</ar-chip>
                }
              </p>
            }
            @if (p.state === 'Picked') {
              <p class="when">
                Picked stock is set aside until the delivery or invoice with reference
                {{ p.reference }} is dispatched, or you cancel this list.
              </p>
            }
            @if ((p.state === 'Open' || p.state === 'Picked') && canManage()) {
              <div class="acts">
                @if (p.state === 'Open') {
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="act(() => api.completePickList(p.id, null), 'Pick list done.')"
                  >
                    Mark all picked
                  </button>
                }
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  (click)="act(() => api.cancelPickList(p.id), 'Pick list cancelled.')"
                >
                  Cancel
                </button>
              </div>
            }
          </section>
        }
      </ar-state>

      <h2>Assembly orders</h2>
      <ar-state
        [loading]="loading()"
        [error]="false"
        what="assembly orders"
        [empty]="!assemblies().length && !loadError()"
        emptyTitle="No assembly orders."
        (retry)="reload()"
      >
        @for (a of assemblies(); track a.id) {
          <section class="card">
            <header>
              <b class="ar-mono">{{ a.number }}</b>
              <ar-chip
                [tone]="a.state === 'Open' ? 'warn' : a.state === 'Completed' ? 'good' : 'neutral'"
                >{{ a.state }}</ar-chip
              >
              <span
                >{{ a.quantity }} × <b class="ar-mono">{{ a.partNumber }}</b> at
                {{ a.locationName }}</span
              >
            </header>
            @for (c of a.components; track c.id) {
              <p class="line">
                <b class="ar-mono">{{ c.partNumber }}</b> {{ c.description }} · needs {{ c.needed }}
                @if (c.usedLots) {
                  · took {{ c.usedLots }}
                }
              </p>
            }
            @if (a.state === 'Open' && canManage()) {
              <div class="acts">
                <button
                  ar-button
                  type="button"
                  variant="primary"
                  [disabled]="busy()"
                  (click)="
                    act(
                      () => api.completeAssembly(a.id),
                      'Assembled: components are out, the finished part is in.'
                    )
                  "
                >
                  Complete
                </button>
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  (click)="act(() => api.cancelAssembly(a.id), 'Assembly cancelled.')"
                >
                  Cancel
                </button>
              </div>
            }
          </section>
        }
      </ar-state>
    </div>

    @if (dialog(); as d) {
      <ar-dialog
        [title]="d === 'pick' ? 'New pick list' : 'New assembly order'"
        (dismiss)="dialog.set(null)"
      >
        @if (d === 'pick') {
          <label class="ar-field">
            <span class="ar-field__label">Order or delivery reference</span>
            <input
              class="ar-field__input"
              [value]="reference()"
              (input)="reference.set($any($event.target).value)"
            />
          </label>
        }
        <label class="ar-field">
          <span class="ar-field__label">Location</span>
          <select class="ar-field__input" (change)="location.set($any($event.target).value)">
            <option value="" [selected]="!location()">Choose…</option>
            @for (l of locations(); track l.id) {
              <option [value]="l.id" [selected]="l.id === location()">{{ l.name }}</option>
            }
          </select>
        </label>
        @if (d === 'assembly') {
          <ar-part-picker label="Finished part" (picked)="finished.set($event)" />
          @if (finished(); as f) {
            <p class="when">Making: {{ f.partNumber }} {{ f.name }}</p>
          }
          <label class="ar-field">
            <span class="ar-field__label">How many to make</span>
            <input
              class="ar-field__input"
              inputmode="decimal"
              [value]="made()"
              (input)="made.set($any($event.target).value)"
            />
          </label>
        }
        <p class="when">
          {{
            d === 'pick'
              ? 'Parts to pick (quantity)'
              : 'Components (quantity for one finished part)'
          }}
        </p>
        @for (l of lines(); track l.productId; let i = $index) {
          <div class="dl">
            <span
              ><b class="ar-mono">{{ l.partNumber }}</b> {{ l.name }}</span
            >
            <input
              class="ar-field__input"
              inputmode="decimal"
              [attr.aria-label]="'Quantity of ' + l.partNumber"
              [value]="l.quantity"
              (input)="setQty(i, $any($event.target).value)"
            />
            <button ar-button type="button" variant="ghost" (click)="removeLine(i)">Remove</button>
          </div>
        }
        <ar-part-picker label="Add a part" (picked)="addLine($event)" />
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="dialog.set(null)">Cancel</button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="create()">
            {{ busy() ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .f {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2h);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    h2 {
      margin: var(--ar-space-2) 0 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
    }
    .card {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-3h);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
    }
    .card header {
      display: flex;
      gap: var(--ar-space-2h);
      align-items: center;
      flex-wrap: wrap;
    }
    .line {
      margin: 0;
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
      flex-wrap: wrap;
    }
    .when {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
    .dl {
      display: grid;
      grid-template-columns: 1fr 100px auto;
      gap: var(--ar-space-2);
      align-items: center;
    }
    .f__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArFulfilment {
  protected readonly api = inject(FulfilmentService);
  private readonly partsApi = inject(PartDetailsService);
  private readonly stockApi = inject(InventoryService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);

  protected readonly picks = signal<PickListDto[]>([]);
  protected readonly assemblies = signal<AssemblyOrderDto[]>([]);
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly scanned = signal<ReadonlySet<string>>(new Set());
  protected readonly dialog = signal<Dialog>(null);
  protected readonly reference = signal('');
  protected readonly location = signal('');
  protected readonly finished = signal<PickedPart | null>(null);
  protected readonly made = signal('1');
  protected readonly lines = signal<DraftLine[]>([]);

  constructor() {
    void this.load();
  }

  protected reload(): void {
    this.loading.set(true);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loadError.set(null);
    try {
      const [picks, assemblies, locations] = await Promise.all([
        firstValueFrom(this.api.getPickLists()),
        firstValueFrom(this.api.getAssemblies()),
        firstValueFrom(this.stockApi.getLocations()),
      ]);
      this.picks.set(picks);
      this.assemblies.set(assemblies);
      this.locations.set(locations.filter((l) => l.isActive));
    } catch (e: unknown) {
      this.loadError.set(readApiError(e, 'Could not load the lists.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Ticks the pick line for the part that was scanned; a part that is not on the list is refused. */
  protected async scan(p: PickListDto, code: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      const hit = await firstValueFrom(this.partsApi.getByBarcode(code));
      const line = hit && p.lines.find((l) => l.partNumber === hit.partNumber);
      if (!hit || !line) {
        this.error.set(
          hit
            ? `${hit.partNumber} is not on pick list ${p.number}.`
            : 'No part has that barcode or part number.',
        );
        return;
      }
      this.scanned.update((s) => new Set(s).add(line.id));
      const left = p.lines.filter((l) => !this.scanned().has(l.id)).length;
      this.notice.set(
        left ? `${line.partNumber} scanned. ${left} to go.` : 'Every line is scanned.',
      );
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The lookup failed.'));
    }
  }

  protected async act(run: () => import('rxjs').Observable<unknown>, done: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(run());
      this.notice.set(done);
      await this.load();
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'That could not be done.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected open(d: Exclude<Dialog, null>): void {
    this.dialogError.set(null);
    this.reference.set('');
    this.location.set('');
    this.finished.set(null);
    this.made.set('1');
    this.lines.set([]);
    this.dialog.set(d);
  }

  protected addLine(p: PickedPart): void {
    if (!this.lines().some((l) => l.productId === p.productId)) {
      this.lines.update((ls) => [...ls, { ...p, quantity: '1' }]);
    }
  }

  protected setQty(i: number, v: string): void {
    this.lines.update((ls) => ls.map((l, k) => (k === i ? { ...l, quantity: v } : l)));
  }

  protected removeLine(i: number): void {
    this.lines.update((ls) => ls.filter((_, k) => k !== i));
  }

  protected async create(): Promise<void> {
    const d = this.dialog();
    const num = (s: string) => Number(s.trim().replace(/,/g, ''));
    const lines = this.lines().map((l) => ({ productId: l.productId, quantity: num(l.quantity) }));
    if (!this.location() || !lines.length || lines.some((l) => !(l.quantity > 0))) {
      this.dialogError.set(
        'Choose the location and add at least one part with a quantity above zero.',
      );
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      if (d === 'pick') {
        if (!this.reference().trim()) throw new Error('Give the order or delivery reference.');
        await firstValueFrom(
          this.api.createPickList({
            reference: this.reference().trim(),
            locationId: this.location(),
            lines,
          }),
        );
      } else {
        const f = this.finished();
        if (!f || !(num(this.made()) > 0))
          throw new Error('Choose the finished part and how many to make.');
        await firstValueFrom(
          this.api.createAssembly({
            productId: f.productId,
            quantity: num(this.made()),
            locationId: this.location(),
            components: lines.map((l) => ({ productId: l.productId, quantityPerUnit: l.quantity })),
          }),
        );
      }
      this.dialog.set(null);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(
        e instanceof Error && !('error' in e)
          ? e.message
          : readApiError(e, 'That could not be saved.'),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
