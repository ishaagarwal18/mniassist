import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { InventoryService, StockLotDto } from '@autoreach/api/inventory/inventory.service';
import { ArButton, ArChip, ArState } from '@autoreach/ui';

/** Batches that expire within the alert window and serial units out of warranty, soonest first. */
@Component({
  selector: 'ar-expiring-lots',
  imports: [ArState, ArTopbar, ArButton, ArChip, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Expiring stock"
      subtitle="Batches near expiry and units out of warranty"
      help="The alert window is set in Stock settings (30 days by default)."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
    </ar-topbar>
    <div class="ex ar-scroll">
      <ar-state
        [loading]="!loaded()"
        [error]="!!error()"
        [errorTitle]="error()"
        what="expiring stock"
        [empty]="!rows().length"
        emptyTitle="Nothing is close to expiry."
        (retry)="reload()"
      >
        <table aria-label="Expiring lots">
          <thead>
            <tr>
              <th>Part</th>
              <th>Number</th>
              <th>Where</th>
              <th class="num">On hand</th>
              <th>Expires</th>
              <th>Warranty until</th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.id) {
              <tr>
                <td class="ar-mono">{{ r.partNumber }}</td>
                <td class="ar-mono">{{ r.number }}</td>
                <td>{{ r.locationName }}</td>
                <td class="num">{{ r.onHand }}</td>
                <td>
                  {{ r.expiresOn ? day(r.expiresOn) : '—' }}
                  @if (r.expired) {
                    <ar-chip tone="bad">Expired</ar-chip>
                  } @else if (r.expiringSoon) {
                    <ar-chip tone="warn">Expires soon</ar-chip>
                  }
                </td>
                <td>
                  {{ r.warrantyUntil ? day(r.warrantyUntil) : '—' }}
                  @if (r.warrantyExpired) {
                    <ar-chip tone="warn">Out of warranty</ar-chip>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </ar-state>
    </div>
  `,
  styles: `
    .ex {
      padding: 16px 24px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    th,
    td {
      padding: 6px 8px;
      text-align: left;
      border-bottom: 1px solid var(--ar-line-200);
    }
    .num {
      text-align: right;
    }
  `,
})
export class ArExpiringLots {
  private readonly api = inject(InventoryService);
  protected readonly rows = signal<StockLotDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loaded = signal(false);

  constructor() {
    void this.load();
  }

  protected day(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  protected reload(): void {
    this.error.set(null);
    this.loaded.set(false);
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.rows.set(await firstValueFrom(this.api.getExpiringLots()));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the expiring stock.'));
    } finally {
      this.loaded.set(true);
    }
  }
}
