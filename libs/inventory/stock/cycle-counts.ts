import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  CycleCountDto,
  CountDueDto,
  CycleCountScope,
  CycleCountState,
  InventoryService,
  StockLocationDto,
} from '@autoreach/api/inventory/inventory.service';
import { ProductService } from '@autoreach/api/library/product.service';
import { PartDetailsService } from '@autoreach/api/inventory/catalogue.service';
import { ArScanBox } from '@autoreach/ui/scan-box';
import { ArButton, ArChip, ArDialog, ArBanner, ArState } from '@autoreach/ui';
import { qty } from './stock-logic';

const SCOPE_LABEL: Record<CycleCountScope, string> = {
  Everything: 'Everything with stock',
  ClassA: 'Class A: the parts that move the most value',
  ClassB: 'Class B',
  ClassC: 'Class C: slow movers',
  Chosen: 'Parts I choose',
};

/**
 * Counting rounds. A count lists parts at a location with what the system says is there; the counter enters what they found and posting
 * records the differences as counts (or sends them for approval when they are worth more than the limit). Parts kept by batch or
 * serial number are counted by number from the stock page.
 */
@Component({
  selector: 'ar-cycle-counts',
  imports: [ArBanner, ArState, ArTopbar, ArButton, ArChip, ArDialog, ArScanBox, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Cycle counts"
      subtitle="Count part of the stock, then post the differences"
      help="Start a count for a location: everything, the most valuable parts (class A) or parts you choose. Enter what you find, then post: differences become counts, and large ones wait for approval."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
      @if (canManage()) {
        <button ar-button type="button" variant="primary" icon="plus" (click)="openCreate()">
          New count
        </button>
      }
    </ar-topbar>

    <div class="cc ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (notice(); as n) {
        <p class="cc__ok" role="status">{{ n }}</p>
      }
      <section class="count">
        <header>
          <b>Due for counting</b>
          <select
            class="ar-field__input"
            aria-label="Location"
            (change)="loadDue($any($event.target).value)"
          >
            <option value="" [selected]="!dueLocation()">Choose a location…</option>
            @for (l of locations(); track l.id) {
              <option [value]="l.id" [selected]="l.id === dueLocation()">{{ l.name }}</option>
            }
          </select>
        </header>
        @if (dueLocation() && !due().length) {
          <p class="cc__hint">
            Nothing is due. Set the counting rhythm in Stock settings (class A parts every N days, B
            twice that, C four times).
          </p>
        }
        @for (d of due(); track d.productId) {
          <p class="cc__hint">
            <b class="ar-mono">{{ d.partNumber }}</b> {{ d.description }} · class {{ d.class }} ·
            {{ d.lastCountedUtc ? 'counted ' + day(d.lastCountedUtc) : 'never counted' }}
            @if (d.overdueDays > 0 && d.lastCountedUtc) {
              · {{ d.overdueDays }} days overdue
            }
          </p>
        }
        @if (due().length && canManage()) {
          <div>
            <button
              ar-button
              type="button"
              variant="primary"
              [disabled]="busy()"
              (click)="startDue()"
            >
              Start a count of these {{ due().length }} parts
            </button>
          </div>
        }
      </section>
      <ar-state
        [loading]="loading()"
        [error]="!!loadError()"
        [errorTitle]="loadError()"
        what="counts"
        [empty]="!counts().length"
        emptyTitle="No counts yet."
        emptyHint="Use New count to list the parts at a location and enter what you find."
        (retry)="reload()"
      >
        @for (c of counts(); track c.id) {
          <section class="count">
            <header>
              <b class="ar-mono">{{ c.number }}</b>
              <ar-chip [tone]="tone(c.state)">{{ c.state }}</ar-chip>
              <span>{{ c.name || label(c.scope) }} at {{ c.locationName }}</span>
              <span class="when">{{ day(c.createdAtUtc) }}</span>
              <button
                type="button"
                class="act"
                [attr.aria-expanded]="openId() === c.id"
                (click)="toggle(c)"
              >
                {{ openId() === c.id ? 'Hide' : c.state === 'Counting' ? 'Count' : 'Show' }}
              </button>
            </header>
            @if (openId() === c.id) {
              @if (c.state === 'Counting' && canManage()) {
                <ar-scan-box label="Scan a part to count one" (code)="scan(c, $event)" />
              }
              <table [attr.aria-label]="'Lines of ' + c.number">
                <thead>
                  <tr>
                    <th>Part</th>
                    <th class="num">System says</th>
                    <th class="num">Counted</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of c.lines; track l.id) {
                    <tr>
                      <td>
                        <b class="ar-mono">{{ l.partNumber }}</b> {{ l.description }}
                      </td>
                      <td class="num">{{ n(l.systemQuantity) }}</td>
                      <td class="num">
                        @if (c.state === 'Counting' && canManage()) {
                          <input
                            class="ar-field__input cc__qty"
                            inputmode="decimal"
                            [attr.aria-label]="'Counted ' + l.partNumber"
                            [value]="entered()[l.id]"
                            (input)="enter(l.id, $any($event.target).value)"
                          />
                        } @else {
                          {{ l.countedQuantity == null ? '—' : n(l.countedQuantity) }}
                        }
                      </td>
                      <td>{{ l.outcome ?? '' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
              @if (c.state === 'Counting' && canManage()) {
                <div class="acts">
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="save(c)"
                  >
                    Save counts
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="post(c)"
                  >
                    Post differences
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="cancel(c)"
                  >
                    Cancel count
                  </button>
                </div>
              }
            }
          </section>
        }
      </ar-state>
    </div>

    @if (creating()) {
      <ar-dialog title="New cycle count" (dismiss)="creating.set(false)">
        <label class="ar-field" for="cc-loc">
          <span class="ar-field__label">Location</span>
          <select
            id="cc-loc"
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
        <label class="ar-field" for="cc-scope">
          <span class="ar-field__label">What to count</span>
          <select
            id="cc-scope"
            class="ar-field__input"
            [value]="scope()"
            (change)="scope.set($any($event.target).value)"
          >
            @for (s of scopes; track s) {
              <option [value]="s" [selected]="s === scope()">{{ label(s) }}</option>
            }
          </select>
        </label>
        <label class="ar-field" for="cc-name">
          <span class="ar-field__label">Name (optional)</span>
          <input
            id="cc-name"
            class="ar-field__input"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
          />
        </label>
        @if (scope() === 'Chosen') {
          @for (p of chosen(); track p.productId) {
            <div class="pickrow">
              <span
                ><b class="ar-mono">{{ p.partNumber }}</b> {{ p.name }}</span
              >
              <button ar-button type="button" variant="ghost" (click)="unchoose(p.productId)">
                Remove
              </button>
            </div>
          }
          <label class="ar-field" for="cc-part">
            <span class="ar-field__label">Add a part</span>
            <input
              id="cc-part"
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
                  <button type="button" class="act" (click)="choose(p)">
                    <b class="ar-mono">{{ p.partNumber }}</b> {{ p.name }}
                  </button>
                </li>
              }
            </ul>
          }
        }
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="creating.set(false)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="create()">
            {{ busy() ? 'Listing…' : 'Start count' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .cc {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .count {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .count header {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .when,
    .cc__hint {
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
    .cc__qty {
      width: 110px;
      text-align: right;
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
    .pickrow {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--ar-space-2);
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
    .cc__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArCycleCounts {
  private readonly api = inject(InventoryService);
  private readonly productsApi = inject(ProductService);
  private readonly partsApi = inject(PartDetailsService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);

  protected readonly scopes: CycleCountScope[] = [
    'Everything',
    'ClassA',
    'ClassB',
    'ClassC',
    'Chosen',
  ];
  protected readonly counts = signal<CycleCountDto[]>([]);
  protected readonly locations = signal<StockLocationDto[]>([]);
  protected readonly openId = signal<string | null>(null);
  protected readonly entered = signal<Record<string, string>>({});
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly due = signal<CountDueDto[]>([]);
  protected readonly dueLocation = signal('');
  protected readonly creating = signal(false);
  protected readonly location = signal('');
  protected readonly scope = signal<CycleCountScope>('Everything');
  protected readonly name = signal('');
  protected readonly query = signal('');
  protected readonly found = signal<{ productId: string; partNumber: string; name: string }[]>([]);
  protected readonly chosen = signal<{ productId: string; partNumber: string; name: string }[]>([]);
  private findTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly open = computed(
    () => this.counts().filter((c) => c.state === 'Counting').length,
  );

  constructor() {
    void this.load();
  }

  protected n(value: number): string {
    return qty(value);
  }

  protected label(s: CycleCountScope): string {
    return SCOPE_LABEL[s] ?? s;
  }

  protected tone(s: CycleCountState): 'neutral' | 'warn' | 'good' | 'bad' {
    return s === 'Counting' ? 'warn' : s === 'Posted' ? 'good' : 'neutral';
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
      const [counts, locations] = await Promise.all([
        firstValueFrom(this.api.getCycleCounts()),
        firstValueFrom(this.api.getLocations()),
      ]);
      this.counts.set(counts);
      this.locations.set(locations.filter((l) => l.isActive));
    } catch (e: unknown) {
      this.loadError.set(readApiError(e, 'Could not load the counts.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggle(c: CycleCountDto): void {
    if (this.openId() === c.id) {
      this.openId.set(null);
      return;
    }
    this.entered.set(
      Object.fromEntries(
        c.lines.map((l) => [l.id, l.countedQuantity == null ? '' : String(l.countedQuantity)]),
      ),
    );
    this.openId.set(c.id);
  }

  /** A scanned part adds one to its line's counted quantity. */
  protected async scan(c: CycleCountDto, code: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      const hit = await firstValueFrom(this.partsApi.getByBarcode(code));
      const line = hit && c.lines.find((l) => l.partNumber === hit.partNumber);
      if (!hit || !line) {
        this.error.set(
          hit
            ? `${hit.partNumber} is not on this count.`
            : 'No part has that barcode or part number.',
        );
        return;
      }
      const now = (Number((this.entered()[line.id] ?? '').replace(/,/g, '')) || 0) + 1;
      this.enter(line.id, String(now));
      this.notice.set(`${line.partNumber}: counted ${now}.`);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The lookup failed.'));
    }
  }

  protected enter(lineId: string, value: string): void {
    this.entered.update((e) => ({ ...e, [lineId]: value }));
  }

  private lines(c: CycleCountDto): { lineId: string; countedQuantity: number | null }[] | null {
    const out: { lineId: string; countedQuantity: number | null }[] = [];
    for (const l of c.lines) {
      const text = (this.entered()[l.id] ?? '').trim().replace(/,/g, '');
      if (text === '') {
        out.push({ lineId: l.id, countedQuantity: null });
        continue;
      }
      const value = Number(text);
      if (!(value >= 0)) {
        this.error.set(`${l.partNumber}: a counted quantity is zero or more.`);
        return null;
      }
      out.push({ lineId: l.id, countedQuantity: value });
    }
    return out;
  }

  protected async save(c: CycleCountDto): Promise<void> {
    const lines = this.lines(c);
    if (!lines) return;
    await this.act(`${c.number}: counts saved.`, () =>
      firstValueFrom(this.api.saveCycleCount(c.id, { lines })),
    );
  }

  protected async post(c: CycleCountDto): Promise<void> {
    const lines = this.lines(c);
    if (!lines) return;
    await this.act(`${c.number} posted.`, async () => {
      await firstValueFrom(this.api.saveCycleCount(c.id, { lines }));
      return firstValueFrom(this.api.postCycleCount(c.id));
    });
  }

  protected async cancel(c: CycleCountDto): Promise<void> {
    await this.act(`${c.number} cancelled.`, () => firstValueFrom(this.api.cancelCycleCount(c.id)));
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

  protected async loadDue(locationId: string): Promise<void> {
    this.dueLocation.set(locationId);
    this.due.set([]);
    if (!locationId) return;
    try {
      this.due.set(await firstValueFrom(this.api.getCountsDue(locationId)));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the parts due for counting.'));
    }
  }

  protected async startDue(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const count = await firstValueFrom(
        this.api.createCycleCount({
          locationId: this.dueLocation(),
          scope: 'Chosen',
          name: 'Scheduled count',
          productIds: this.due().map((d) => d.productId),
        }),
      );
      this.notice.set(`${count.number} started with ${count.lines.length} parts to count.`);
      await this.load();
      await this.loadDue(this.dueLocation());
      this.openId.set(count.id);
      this.entered.set({});
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The count could not be started.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected openCreate(): void {
    this.dialogError.set(null);
    this.location.set('');
    this.scope.set('Everything');
    this.name.set('');
    this.query.set('');
    this.found.set([]);
    this.chosen.set([]);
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

  protected choose(p: { productId: string; partNumber: string; name: string }): void {
    if (!this.chosen().some((c) => c.productId === p.productId)) {
      this.chosen.update((c) => [...c, p]);
    }
    this.query.set('');
    this.found.set([]);
  }

  protected unchoose(productId: string): void {
    this.chosen.update((c) => c.filter((p) => p.productId !== productId));
  }

  protected async create(): Promise<void> {
    if (!this.location()) {
      this.dialogError.set('Choose a location.');
      return;
    }
    if (this.scope() === 'Chosen' && !this.chosen().length) {
      this.dialogError.set('Add at least one part to count.');
      return;
    }
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const count = await firstValueFrom(
        this.api.createCycleCount({
          locationId: this.location(),
          scope: this.scope(),
          name: this.name().trim() || null,
          productIds: this.scope() === 'Chosen' ? this.chosen().map((p) => p.productId) : null,
        }),
      );
      this.creating.set(false);
      this.notice.set(`${count.number} started with ${count.lines.length} parts to count.`);
      await this.load();
      this.openId.set(count.id);
      this.entered.set({});
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'The count could not be started.'));
    } finally {
      this.busy.set(false);
    }
  }
}
