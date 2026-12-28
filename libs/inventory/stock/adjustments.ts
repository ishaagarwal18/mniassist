import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { rupees } from '@autoreach/core/util/rupees';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  AdjustmentState,
  InventoryService,
  StockAdjustmentDto,
} from '@autoreach/api/inventory/inventory.service';
import { ArButton, ArChip, ArDialog, ArBanner, ArState } from '@autoreach/ui';
import { qty } from './stock-logic';

type Decision = { adjustment: StockAdjustmentDto; approve: boolean };

/**
 * Adjustments and counts that were worth more than the approval limit (set in Stock settings). Stock changes only when someone with
 * the approve permission accepts one; rejecting or withdrawing it leaves stock as it is.
 */
@Component({
  selector: 'ar-stock-adjustments',
  imports: [ArBanner, ArState, ArTopbar, ArButton, ArChip, ArDialog, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Stock adjustments"
      subtitle="Changes waiting for a decision"
      help="Adjustments and counts worth more than the approval limit wait here. Approving posts the change to stock as asked; rejecting leaves stock alone."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
    </ar-topbar>

    <div class="ad ar-scroll">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (notice(); as n) {
        <p class="ad__ok" role="status">{{ n }}</p>
      }
      <div class="ad__filter">
        <label class="ad__radio" for="ad-wait">
          <input
            id="ad-wait"
            type="radio"
            name="ad-filter"
            [checked]="showing() === 'Pending'"
            (change)="show('Pending')"
          />
          Waiting
        </label>
        <label class="ad__radio" for="ad-all">
          <input
            id="ad-all"
            type="radio"
            name="ad-filter"
            [checked]="showing() === ''"
            (change)="show('')"
          />
          All
        </label>
      </div>
      <ar-state
        [loading]="loading()"
        [error]="!!loadError()"
        [errorTitle]="loadError()"
        what="adjustments"
        [empty]="!items().length"
        [emptyTitle]="
          showing() === 'Pending'
            ? 'Nothing is waiting.'
            : 'No adjustments have waited for approval yet.'
        "
        [emptyHint]="
          showing() === 'Pending'
            ? 'Adjustments and counts above the approval limit appear here.'
            : null
        "
        (retry)="reload()"
      >
        @for (a of items(); track a.id) {
          <section class="adj">
            <header>
              <b class="ar-mono">{{ a.number }}</b>
              <ar-chip [tone]="tone(a.state)">{{ a.state }}</ar-chip>
              <span>{{ a.isCount ? 'Count' : 'Adjustment' }}</span>
              <span class="when">{{ day(a.createdAtUtc) }}</span>
            </header>
            <p class="line">
              <b class="ar-mono">{{ a.partNumber }}</b> {{ a.productName }} at {{ a.locationName
              }}{{ a.binCode ? ' (bin ' + a.binCode + ')' : ''
              }}{{ a.lotNumber ? ', ' + a.lotNumber : '' }}
            </p>
            <p class="line">
              <b>{{ a.quantity > 0 ? '+' : '' }}{{ n(a.quantity) }}</b> worth
              {{ money(a.valueImpactInPaise) }}: {{ a.reason
              }}{{ a.projectRef ? ' · for ' + a.projectRef : '' }}
            </p>
            @if (a.decisionNote) {
              <p class="when">Decision note: {{ a.decisionNote }}</p>
            }
            @if (a.state === 'Pending') {
              <div class="acts">
                @if (canApprove()) {
                  <button
                    ar-button
                    type="button"
                    variant="primary"
                    [disabled]="busy()"
                    (click)="decide(a, true)"
                  >
                    Approve
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="decide(a, false)"
                  >
                    Reject
                  </button>
                }
                @if (canManage()) {
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="withdraw(a)"
                  >
                    Withdraw
                  </button>
                }
              </div>
            }
          </section>
        }
      </ar-state>
    </div>

    @if (deciding(); as d) {
      <ar-dialog
        [title]="(d.approve ? 'Approve ' : 'Reject ') + d.adjustment.number"
        (dismiss)="deciding.set(null)"
      >
        <p class="ad__hint">
          {{
            d.approve
              ? 'Stock changes now, as asked: ' +
                n(d.adjustment.quantity) +
                ' of ' +
                d.adjustment.partNumber +
                '.'
              : 'Stock stays as it is.'
          }}
        </p>
        <label class="ar-field" for="ad-note">
          <span class="ar-field__label">Note (optional)</span>
          <input
            id="ad-note"
            class="ar-field__input"
            [value]="note()"
            (input)="note.set($any($event.target).value)"
          />
        </label>
        @if (dialogError(); as e) {
          <ar-banner tone="bad">{{ e }}</ar-banner>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="deciding.set(null)">
            Cancel
          </button>
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="confirm()">
            {{ busy() ? 'Saving…' : d.approve ? 'Approve' : 'Reject' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    .ad {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .ad__filter {
      display: flex;
      gap: var(--ar-space-4);
    }
    .ad__radio {
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .adj {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-4);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
    }
    .adj header {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      flex-wrap: wrap;
    }
    .line,
    .when,
    .ad__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .when,
    .ad__hint {
      color: var(--ar-ink-500);
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
    .ad__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArStockAdjustments {
  private readonly api = inject(InventoryService);
  private readonly permissions = inject(PermissionService);
  protected readonly canApprove = grantedPolicy('AutoReach.Inventory.Approve', this.permissions);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);

  protected readonly all = signal<StockAdjustmentDto[]>([]);
  protected readonly showing = signal<AdjustmentState | ''>('Pending');
  protected readonly items = computed(() =>
    this.all().filter((a) => !this.showing() || a.state === this.showing()),
  );
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly dialogError = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly deciding = signal<Decision | null>(null);
  protected readonly note = signal('');

  constructor() {
    void this.load();
  }

  protected n(value: number): string {
    return qty(value);
  }

  protected money(paise: number): string {
    return rupees(paise);
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  protected tone(s: AdjustmentState): 'neutral' | 'warn' | 'good' | 'bad' {
    return s === 'Pending'
      ? 'warn'
      : s === 'Approved'
        ? 'good'
        : s === 'Rejected'
          ? 'bad'
          : 'neutral';
  }

  protected show(state: AdjustmentState | ''): void {
    this.showing.set(state);
  }

  protected reload(): void {
    this.loading.set(true);
    void this.load();
  }

  private async load(): Promise<void> {
    this.loadError.set(null);
    try {
      this.all.set(await firstValueFrom(this.api.getAdjustments()));
    } catch (e: unknown) {
      this.loadError.set(readApiError(e, 'Could not load the adjustments.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected decide(adjustment: StockAdjustmentDto, approve: boolean): void {
    this.dialogError.set(null);
    this.note.set('');
    this.deciding.set({ adjustment, approve });
  }

  protected async confirm(): Promise<void> {
    const d = this.deciding();
    if (!d) return;
    this.busy.set(true);
    this.dialogError.set(null);
    try {
      const note = this.note().trim() || null;
      await firstValueFrom(
        d.approve
          ? this.api.approveAdjustment(d.adjustment.id, note)
          : this.api.rejectAdjustment(d.adjustment.id, note),
      );
      this.deciding.set(null);
      this.notice.set(`${d.adjustment.number} ${d.approve ? 'approved and posted' : 'rejected'}.`);
      await this.load();
    } catch (e: unknown) {
      this.dialogError.set(readApiError(e, 'That could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async withdraw(a: StockAdjustmentDto): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.cancelAdjustment(a.id));
      this.notice.set(`${a.number} withdrawn.`);
      await this.load();
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'That could not be withdrawn.'));
    } finally {
      this.busy.set(false);
    }
  }
}
