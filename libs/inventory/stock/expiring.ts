import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { InventoryService, StockLotDto } from '@autoreach/api/inventory/inventory.service';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArButton, ArCard, ArChip, ArState } from '@autoreach/ui';
import { ArGrid } from '@autoreach/ui/grid';

/** Batches that expire within the alert window and serial units out of warranty, soonest first. */
@Component({
  selector: 'ar-expiring-lots',
  imports: [ArState, ArTopbar, ArButton, ArCard, ArChip, ArGrid, GridModule, RouterLink],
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
        <ar-card>
          <ejs-grid arGrid="expiring-stock" [dataSource]="rows()">
            <e-columns>
              <e-column field="partNumber" headerText="Part" width="150">
                <ng-template #template let-r>
                  <span class="ar-mono">{{ r.partNumber }}</span>
                </ng-template>
              </e-column>
              <e-column field="number" headerText="Number" width="150">
                <ng-template #template let-r>
                  <span class="ar-mono">{{ r.number }}</span>
                </ng-template>
              </e-column>
              <e-column field="locationName" headerText="Where" width="150" />
              <e-column
                field="onHand"
                headerText="On hand"
                type="number"
                textAlign="Right"
                width="100"
              />
              <e-column field="expiresOn" headerText="Expires" width="200">
                <ng-template #template let-r>
                  {{ r.expiresOn ? day(r.expiresOn) : '—' }}
                  @if (r.expired) {
                    <ar-chip tone="bad">Expired</ar-chip>
                  } @else if (r.expiringSoon) {
                    <ar-chip tone="warn">Expires soon</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column field="warrantyUntil" headerText="Warranty until" width="250">
                <ng-template #template let-r>
                  {{ r.warrantyUntil ? day(r.warrantyUntil) : '—' }}
                  @if (r.warrantyExpired) {
                    <ar-chip tone="warn">Out of warranty</ar-chip>
                  }
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        </ar-card>
      </ar-state>
    </div>
  `,
  styles: `
    .ex {
      padding: var(--ar-space-4) var(--ar-space-6);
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
