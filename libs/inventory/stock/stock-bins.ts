import { errorMessage } from '@autoreach/core/util/error-message';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { readApiError } from '@autoreach/core/util/api-error';
import {
  InventoryService,
  StockBinDto,
  StockLocationDto,
} from '@autoreach/api/inventory/inventory.service';
import { LabelDto, PartDetailsService } from '@autoreach/api/inventory/catalogue.service';
import { ArButton, ArLoadFailed } from '@autoreach/ui';
import { ArLabelPrint, PrintLabel } from './label-print';

/**
 * Bins inside the stock locations: a shelf, a rack, a zone. A part has a usual bin at each location, and every movement names the
 * bin it used. Quantities are still kept per location; a bin's capacity is a guide, never a limit.
 */
@Component({
  selector: 'ar-stock-bins',
  imports: [ArLoadFailed, ArButton, ArLabelPrint],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bins">
      <span class="ar-field__label">Bins</span>
      @if (loadError(); as e) {
        <ar-load-failed [message]="e" (retry)="load()" />
      }
      @for (b of bins(); track b.id) {
        <div class="bin-row" [class.bin-row--off]="!b.isActive">
          <span class="ar-mono">{{ b.code }}</span>
          <span class="bin-where"
            >{{ b.locationName }}{{ b.zone ? ' · zone ' + b.zone : ''
            }}{{ b.maxCapacity ? ' · holds ' + b.maxCapacity : '' }}</span
          >
          <button ar-button type="button" variant="ghost" (click)="printOne(b)">Print</button>
          <button ar-button type="button" variant="ghost" (click)="label(b)">ZPL</button>
          <button ar-button type="button" variant="ghost" [disabled]="busy()" (click)="toggle(b)">
            {{ b.isActive ? 'Stop using' : 'Use again' }}
          </button>
        </div>
      } @empty {
        <p class="bin-hint">No bins yet. Add one for each shelf or rack you want a part kept on.</p>
      }
      @if (bins().length) {
        <button ar-button type="button" variant="ghost" (click)="printAll()">
          Print all bin labels
        </button>
      }
      @if (toPrint().length) {
        <ar-label-print [labels]="toPrint()" (closed)="toPrint.set([])" />
      }
      @if (zpl(); as z) {
        <div class="bin-label">
          <span class="ar-field__label">Label for {{ z.title }} (ZPL, for a Zebra printer)</span>
          <pre class="ar-mono">{{ z.zpl }}</pre>
          <button ar-button type="button" variant="ghost" (click)="download(z)">
            Download .zpl
          </button>
        </div>
      }
      <div class="bin-add">
        <select
          class="ar-field__input"
          aria-label="Location of the new bin"
          [value]="location()"
          (change)="location.set($any($event.target).value)"
        >
          <option value="">Location…</option>
          @for (l of locations(); track l.id) {
            <option [value]="l.id" [selected]="l.id === location()">{{ l.name }}</option>
          }
        </select>
        <input
          class="ar-field__input"
          aria-label="Bin code"
          placeholder="Code, e.g. A-03-02"
          [value]="code()"
          (input)="code.set($any($event.target).value)"
          (keydown.enter)="add()"
        />
        <input
          class="ar-field__input"
          aria-label="Zone"
          placeholder="Zone (optional)"
          [value]="zone()"
          (input)="zone.set($any($event.target).value)"
        />
        <input
          class="ar-field__input"
          aria-label="Capacity"
          inputmode="decimal"
          placeholder="Holds (optional)"
          [value]="capacity()"
          (input)="capacity.set($any($event.target).value)"
        />
        <button
          ar-button
          type="button"
          variant="ghost"
          [disabled]="busy() || !location() || !code().trim()"
          (click)="add()"
        >
          Add bin
        </button>
      </div>
      @if (error(); as e) {
        <p class="bin-err" role="alert">{{ e }}</p>
      }
    </div>
  `,
  styles: `
    .bins {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .bin-label pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      margin: var(--ar-space-1) 0;
    }
    .bin-row {
      display: flex;
      gap: var(--ar-space-3);
      align-items: center;
      justify-content: space-between;
    }
    .bin-row--off {
      opacity: 0.6;
    }
    .bin-where,
    .bin-hint {
      margin: 0;
      flex: 1;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .bin-add {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: var(--ar-space-2);
      align-items: end;
    }
    .bin-err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
  `,
})
export class ArStockBins {
  private readonly api = inject(InventoryService);
  private readonly parts = inject(PartDetailsService);

  readonly locations = input<StockLocationDto[]>([]);

  protected readonly bins = signal<StockBinDto[]>([]);

  protected readonly loadError = signal<string | null>(null);
  protected readonly location = signal('');
  protected readonly code = signal('');
  protected readonly zone = signal('');
  protected readonly capacity = signal('');
  protected readonly busy = signal(false);
  protected readonly zpl = signal<LabelDto | null>(null);
  protected readonly toPrint = signal<PrintLabel[]>([]);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadError.set(null);
    try {
      this.bins.set(await firstValueFrom(this.api.getBins()));
    } catch (e: unknown) {
      this.bins.set([]);
      this.loadError.set(errorMessage(e, 'The bins could not be loaded.'));
    }
  }

  protected async add(): Promise<void> {
    if (!this.location() || !this.code().trim()) return;
    const cap = this.capacity().trim() === '' ? null : Number(this.capacity().replace(/,/g, ''));
    if (cap !== null && !(cap > 0)) {
      this.error.set('Capacity is a number above zero, or leave it blank.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.api.createBin({
          locationId: this.location(),
          code: this.code().trim(),
          zone: this.zone().trim() || null,
          maxCapacity: cap,
        }),
      );
      this.code.set('');
      this.zone.set('');
      this.capacity.set('');
      await this.load();
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The bin could not be added.'));
    } finally {
      this.busy.set(false);
    }
  }

  private binLabel(b: StockBinDto): PrintLabel {
    return { code: b.code, title: b.code, line: b.locationName };
  }

  protected printOne(b: StockBinDto): void {
    this.toPrint.set([this.binLabel(b)]);
  }

  protected printAll(): void {
    this.toPrint.set(
      this.bins()
        .filter((b) => b.isActive)
        .map((b) => this.binLabel(b)),
    );
  }

  protected async label(b: StockBinDto): Promise<void> {
    this.error.set(null);
    try {
      this.zpl.set(await firstValueFrom(this.parts.getBinLabel(b.id)));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not make the label.'));
    }
  }

  protected download(z: LabelDto): void {
    const url = URL.createObjectURL(new Blob([z.zpl], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${z.title.replace(/[^\w.-]+/g, '-')}.zpl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  protected async toggle(b: StockBinDto): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.api.updateBin(b.id, {
          locationId: b.locationId,
          code: b.code,
          zone: b.zone,
          aisle: b.aisle,
          rack: b.rack,
          shelf: b.shelf,
          maxCapacity: b.maxCapacity,
          isActive: !b.isActive,
        }),
      );
      await this.load();
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The bin could not be changed.'));
    } finally {
      this.busy.set(false);
    }
  }
}
