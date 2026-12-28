import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import { BackorderLineDto } from '@autoreach/api/sales/sales-order.models';
import { ArButton, ArChip } from '@autoreach/ui';

/** Open order lines that stock on hand cannot fill, earliest order first. Held orders are marked. */
@Component({
  selector: 'ar-backorders',
  imports: [ArTopbar, ArButton, ArChip, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Backorders"
      subtitle="Orders waiting for stock"
      help="Lines still to send that stock on hand cannot fill. Earlier orders take stock first."
    >
      <a ar-button variant="ghost" routerLink="/sales/orders">Back to orders</a>
    </ar-topbar>
    <div class="bo ar-scroll">
      @if (error(); as e) {
        <p class="bo__err" role="alert">{{ e }}</p>
      }
      @if (loaded() && rows().length === 0 && !error()) {
        <p class="bo__hint">
          Nothing is waiting for stock. Stock must be kept in this app for this list.
        </p>
      }
      @if (rows().length) {
        <table aria-label="Backordered order lines">
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer</th>
              <th>Part</th>
              <th class="num">To send</th>
              <th class="num">Can fill</th>
              <th class="num">Short</th>
            </tr>
          </thead>
          <tbody>
            @for (r of rows(); track r.salesOrderId + r.partNumber) {
              <tr>
                <td>
                  <a [routerLink]="['/sales/orders', r.salesOrderId]">{{ r.orderNumber }}</a>
                  @if (r.onHold) {
                    <ar-chip tone="warn">On hold</ar-chip>
                  }
                </td>
                <td>{{ r.customerName }}</td>
                <td>
                  <b class="ar-mono">{{ r.partNumber }}</b> {{ r.description }}
                </td>
                <td class="num">{{ r.outstanding }}</td>
                <td class="num">{{ r.available }}</td>
                <td class="num">{{ r.short }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .bo {
      padding: var(--ar-space-4) var(--ar-space-6);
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
    .bo__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .bo__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
  `,
})
export class ArBackorders {
  private readonly api = inject(SalesOrderService);
  protected readonly rows = signal<BackorderLineDto[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly loaded = signal(false);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.rows.set(await firstValueFrom(this.api.getBackorders()));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the backorders.'));
    } finally {
      this.loaded.set(true);
    }
  }
}
