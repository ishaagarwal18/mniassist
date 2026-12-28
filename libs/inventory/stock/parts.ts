import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  LabelDto,
  PartDetailsDto,
  PartDetailsService,
  PartDocumentType,
  ItemGroupDto,
  PartLifecycle,
} from '@autoreach/api/inventory/catalogue.service';
import { ArButton } from '@autoreach/ui';
import { ArBarcodeScanner } from '@autoreach/ui/barcode-scanner';
import { ArLabelPrint, PrintLabel } from './label-print';
import { ArPartPicker, PickedPart } from './part-picker';

/** One part's master record: life-cycle, barcode, unit conversions, alternates, documents and a label to print. */
@Component({
  selector: 'ar-parts',
  imports: [ArTopbar, ArButton, ArPartPicker, RouterLink, ArBarcodeScanner, ArLabelPrint],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Part details"
      subtitle="Item master"
      help="Look a part up by search or by scanning its barcode, then keep its life-cycle, conversions, alternates and documents here."
    >
      <a ar-button variant="ghost" routerLink="/stock">Back to stock</a>
    </ar-topbar>
    <div class="p ar-scroll">
      @if (error(); as e) {
        <p class="p__err" role="alert">{{ e }}</p>
      }
      @if (notice(); as n) {
        <p class="p__ok" role="status">{{ n }}</p>
      }
      <ar-part-picker label="Find a part" (picked)="load($event.productId)" />
      <label class="ar-field">
        <span class="ar-field__label">Or scan a barcode</span>
        <input
          class="ar-field__input"
          (keydown.enter)="scan($any($event.target).value); $any($event.target).value = ''"
        />
      </label>
      <button ar-button type="button" variant="ghost" (click)="scanning.set(true)">
        Scan with the camera
      </button>
      @if (scanning()) {
        <ar-barcode-scanner
          (scanned)="scanning.set(false); scan($event)"
          (closed)="scanning.set(false)"
        />
      }

      @if (groups().length) {
        <section class="card">
          <h2>Item groups</h2>
          @for (g of groups(); track g.group) {
            <p class="row">
              <b>{{ g.group }}</b> · {{ g.parts }} parts · {{ g.available }} in stock
              <span class="when">{{ g.sample.join(', ') }}</span>
            </p>
          }
        </section>
      }

      @if (d(); as p) {
        <section class="card">
          <h2>
            <span class="ar-mono">{{ p.partNumber }}</span> {{ p.name }}
          </h2>
          <label class="ar-field">
            <span class="ar-field__label">Life-cycle</span>
            <select
              class="ar-field__input"
              [disabled]="!canManage()"
              (change)="lifecycle.set($any($event.target).value)"
            >
              @for (l of lifecycles; track l) {
                <option [value]="l" [selected]="l === lifecycle()">{{ l }}</option>
              }
            </select>
          </label>
          <label class="ar-field">
            <span class="ar-field__label">Barcode</span>
            <input
              class="ar-field__input"
              [value]="barcode()"
              [disabled]="!canManage()"
              (input)="barcode.set($any($event.target).value)"
            />
          </label>
          <label class="ar-field">
            <span class="ar-field__label">Manufacturer part number</span>
            <input
              class="ar-field__input"
              [value]="mpn()"
              [disabled]="!canManage()"
              (input)="mpn.set($any($event.target).value)"
            />
          </label>
          <p class="when">Item group: {{ p.group || '(none)' }} (the catalogue category)</p>
          @if (variantOf()) {
            <p class="row">
              Variant of <b class="ar-mono">{{ variantOf()!.partNumber }}</b>
              @if (canManage()) {
                <button ar-button type="button" variant="ghost" (click)="variantOf.set(null)">
                  Not a variant
                </button>
              }
            </p>
            <label class="ar-field">
              <span class="ar-field__label">What sets it apart (24 V, red)</span>
              <input
                class="ar-field__input"
                maxlength="64"
                [value]="variantLabel()"
                [disabled]="!canManage()"
                (input)="variantLabel.set($any($event.target).value)"
              />
            </label>
          } @else if (canManage()) {
            <ar-part-picker label="Make this a variant of" (picked)="variantOf.set($event)" />
          }
          @for (v of p.variants; track v.productId) {
            <p class="row">
              Variant <b class="ar-mono">{{ v.partNumber }}</b> {{ v.label }} · {{ v.available }} in
              stock
            </p>
          }
          <label class="ar-field">
            <span class="ar-field__label">Notes</span>
            <input
              class="ar-field__input"
              [value]="notes()"
              [disabled]="!canManage()"
              (input)="notes.set($any($event.target).value)"
            />
          </label>
          <div class="acts">
            @if (canManage()) {
              <button
                ar-button
                type="button"
                variant="primary"
                [disabled]="busy()"
                (click)="save(p)"
              >
                Save
              </button>
            }
            <button ar-button type="button" variant="ghost" (click)="printing.set(true)">
              Print label
            </button>
            <button ar-button type="button" variant="ghost" (click)="label(p)">
              Part label (ZPL)
            </button>
          </div>
          @if (printing()) {
            <ar-label-print [labels]="[printLabel(p)]" (closed)="printing.set(false)" />
          }
          @if (zpl(); as z) {
            <pre class="zpl">{{ z.zpl }}</pre>
            <button ar-button type="button" variant="ghost" (click)="download(z)">
              Download .zpl
            </button>
          }
        </section>

        <section class="card">
          <h2>Units it can be moved in</h2>
          @for (c of p.conversions; track c.id) {
            <p class="row">
              1 {{ c.unit }} = {{ c.factor }} {{ p.unit }}
              @if (canManage()) {
                <button ar-button type="button" variant="ghost" (click)="drop('conversion', c.id)">
                  Remove
                </button>
              }
            </p>
          } @empty {
            <p class="when">None. Stock is in {{ p.unit }}.</p>
          }
          @if (canManage()) {
            <div class="add">
              <input
                class="ar-field__input"
                placeholder="Unit, e.g. box"
                aria-label="Unit"
                [value]="convUnit()"
                (input)="convUnit.set($any($event.target).value)"
              />
              <input
                class="ar-field__input"
                placeholder="Makes how many"
                aria-label="Factor"
                inputmode="decimal"
                [value]="convFactor()"
                (input)="convFactor.set($any($event.target).value)"
              />
              <button ar-button type="button" (click)="addConversion(p)">Add</button>
            </div>
          }
        </section>

        <section class="card">
          <h2>Alternates</h2>
          @for (a of p.alternates; track a.id) {
            <p class="row">
              <b class="ar-mono">{{ a.partNumber }}</b> {{ a.name }} · {{ a.available }} in stock
              @if (a.note) {
                <span class="when">{{ a.note }}</span>
              }
              @if (canManage()) {
                <button ar-button type="button" variant="ghost" (click)="drop('alternate', a.id)">
                  Remove
                </button>
              }
            </p>
          } @empty {
            <p class="when">No alternates.</p>
          }
          @if (canManage()) {
            <ar-part-picker label="Add an alternate" (picked)="addAlternate(p, $event)" />
          }
        </section>

        <section class="card">
          <h2>Documents</h2>
          @for (x of p.documents; track x.id) {
            <p class="row">
              <span class="when">{{ x.type }}</span>
              <a [href]="x.url" target="_blank" rel="noopener noreferrer">{{ x.title }}</a>
              @if (canManage()) {
                <button ar-button type="button" variant="ghost" (click)="drop('document', x.id)">
                  Remove
                </button>
              }
            </p>
          } @empty {
            <p class="when">No documents.</p>
          }
          @if (canManage()) {
            <div class="add">
              <select
                class="ar-field__input"
                aria-label="Type"
                (change)="docType.set($any($event.target).value)"
              >
                @for (t of docTypes; track t) {
                  <option [value]="t" [selected]="t === docType()">{{ t }}</option>
                }
              </select>
              <input
                class="ar-field__input"
                placeholder="Title"
                aria-label="Title"
                [value]="docTitle()"
                (input)="docTitle.set($any($event.target).value)"
              />
              <input
                class="ar-field__input"
                placeholder="https://…"
                aria-label="Link"
                [value]="docUrl()"
                (input)="docUrl.set($any($event.target).value)"
              />
              <button ar-button type="button" (click)="addDocument(p)">Add</button>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .p {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
      padding: var(--ar-space-4) var(--ar-space-6);
    }
    .card {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-3h);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    h2 {
      margin: 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
    }
    .row {
      margin: 0;
      display: flex;
      gap: var(--ar-space-2h);
      align-items: center;
      flex-wrap: wrap;
    }
    .add {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: var(--ar-space-2);
    }
    .acts {
      display: flex;
      gap: var(--ar-space-2);
    }
    .zpl {
      margin: 0;
      padding: var(--ar-space-2);
      overflow: auto;
      background: var(--ar-line-100, #f4f4f5);
      font: 400 var(--ar-fs-sm) var(--ar-font-mono, monospace);
    }
    .when {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .p__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .p__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
  `,
})
export class ArParts {
  protected readonly api = inject(PartDetailsService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Inventory.Manage', this.permissions);
  protected readonly lifecycles: PartLifecycle[] = [
    'Active',
    'NotRecommendedForNewDesign',
    'LastTimeBuy',
    'EndOfLife',
    'Obsolete',
  ];
  protected readonly docTypes: PartDocumentType[] = [
    'Datasheet',
    'WiringDiagram',
    'Drawing',
    'Manual',
    'Certificate',
    'Other',
  ];

  protected readonly d = signal<PartDetailsDto | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly zpl = signal<LabelDto | null>(null);
  protected readonly lifecycle = signal<PartLifecycle>('Active');
  protected readonly barcode = signal('');
  protected readonly scanning = signal(false);
  protected readonly printing = signal(false);
  protected readonly mpn = signal('');
  protected readonly variantOf = signal<PickedPart | null>(null);
  protected readonly variantLabel = signal('');
  protected readonly groups = signal<ItemGroupDto[]>([]);
  protected readonly notes = signal('');
  protected readonly convUnit = signal('');
  protected readonly convFactor = signal('');
  protected readonly docType = signal<PartDocumentType>('Datasheet');
  protected readonly docTitle = signal('');
  protected readonly docUrl = signal('');

  private show(p: PartDetailsDto): void {
    this.d.set(p);
    this.lifecycle.set(p.lifecycle);
    this.barcode.set(p.barcode ?? '');
    this.mpn.set(p.manufacturerPartNumber ?? '');
    this.notes.set(p.notes ?? '');
    this.variantOf.set(
      p.variantOfProductId
        ? {
            productId: p.variantOfProductId,
            partNumber: p.variantOfPartNumber ?? '',
            name: '',
          }
        : null,
    );
    this.variantLabel.set(p.variantLabel ?? '');
  }

  constructor() {
    void firstValueFrom(this.api.getGroups()).then(
      (g) => this.groups.set(g),
      () => this.groups.set([]),
    );
  }

  protected async load(productId: string): Promise<void> {
    this.error.set(null);
    this.zpl.set(null);
    try {
      this.show(await firstValueFrom(this.api.get(productId)));
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Could not load the part.'));
    }
  }

  protected async scan(code: string): Promise<void> {
    if (!code.trim()) return;
    try {
      const hit = await firstValueFrom(this.api.getByBarcode(code.trim()));
      if (hit) await this.load(hit.productId);
      else this.error.set('No part has that barcode or part number.');
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The lookup failed.'));
    }
  }

  protected async run(
    call: () => import('rxjs').Observable<PartDetailsDto>,
    done?: string,
  ): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      this.show(await firstValueFrom(call()));
      if (done) this.notice.set(done);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'That could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected drop(kind: 'conversion' | 'alternate' | 'document', id: string): Promise<void> {
    const part = this.d();
    if (!part) return Promise.resolve();
    const call = {
      conversion: () => this.api.removeConversion(part.productId, id),
      alternate: () => this.api.removeAlternate(part.productId, id),
      document: () => this.api.removeDocument(part.productId, id),
    }[kind];
    return this.run(call);
  }

  protected save(p: PartDetailsDto): Promise<void> {
    return this.run(
      () =>
        this.api.save(p.productId, {
          lifecycle: this.lifecycle(),
          barcode: this.barcode().trim() || null,
          manufacturerPartNumber: this.mpn().trim() || null,
          notes: this.notes().trim() || null,
          variantOfProductId: this.variantOf()?.productId ?? null,
          variantLabel: this.variantLabel().trim() || null,
          replacementProductId: p.replacementProductId ?? null,
        }),
      'Saved.',
    );
  }

  protected addConversion(p: PartDetailsDto): Promise<void> {
    const factor = Number(this.convFactor().trim());
    if (!this.convUnit().trim() || !(factor > 0)) {
      this.error.set('Give the unit and how many of the part’s own unit it makes.');
      return Promise.resolve();
    }
    const unit = this.convUnit().trim();
    this.convUnit.set('');
    this.convFactor.set('');
    return this.run(() => this.api.addConversion(p.productId, { unit, factor }));
  }

  protected addAlternate(p: PartDetailsDto, a: PickedPart): Promise<void> {
    return this.run(() => this.api.addAlternate(p.productId, { alternateProductId: a.productId }));
  }

  protected addDocument(p: PartDetailsDto): Promise<void> {
    if (!this.docTitle().trim() || !this.docUrl().trim()) {
      this.error.set('Give the document a title and a link.');
      return Promise.resolve();
    }
    const input = {
      type: this.docType(),
      title: this.docTitle().trim(),
      url: this.docUrl().trim(),
    };
    this.docTitle.set('');
    this.docUrl.set('');
    return this.run(() => this.api.addDocument(p.productId, input));
  }

  /** What the printed label shows: the barcode when the part has one, else its part number. */
  protected printLabel(p: PartDetailsDto): PrintLabel {
    return { code: p.barcode || p.partNumber, title: p.name, line: p.partNumber };
  }

  protected async label(p: PartDetailsDto): Promise<void> {
    try {
      this.zpl.set(await firstValueFrom(this.api.getPartLabel(p.productId)));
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
}
