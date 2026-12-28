import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injectable,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { inr } from '@autoreach/core/util/format';
import { PartDetailsService } from '@autoreach/api/inventory/catalogue.service';
import { ProductDto, ProductService } from '@autoreach/api/library/product.service';
import { ArBarcodeScanner } from '@autoreach/ui/barcode-scanner';
import { ArIcon } from '@autoreach/ui/icon';

/** Searches the product catalogue for item lines; remembers when the role may not read it, so no line asks again. */
@Injectable({ providedIn: 'root' })
export class CatalogueSearch {
  private readonly api = inject(ProductService);
  private readonly parts = inject(PartDetailsService);

  /** The catalogue answered 403: lines are typed by hand. */
  readonly blocked = signal(false);

  /** The product whose barcode (or part number) is this code, or null when none or the role may not read part details. */
  async byBarcode(code: string): Promise<ProductDto | null> {
    const c = code.trim();
    if (!c) return null;
    try {
      const hit = await firstValueFrom(this.parts.getByBarcode(c, { skipHandleError: true }));
      if (!hit) return null;
      return await firstValueFrom(this.api.get(hit.productId, { skipHandleError: true }));
    } catch {
      return null;
    }
  }

  async search(term: string): Promise<ProductDto[]> {
    if (this.blocked()) return [];
    try {
      const page = await firstValueFrom(
        this.api.getList(
          { filter: term.trim() || null, activeOnly: true, skipCount: 0, maxResultCount: 10 },
          { skipHandleError: true },
        ),
      );
      return page.items ?? [];
    } catch (e: unknown) {
      if ((e as { status?: number })?.status === 403) this.blocked.set(true);
      return [];
    }
  }
}

/**
 * The Item name box of a sales line: typing (or focusing it) lists matching catalogue products; picking one reports the product
 * so the line can fill its item number, description and the rest. Plain typing is reported too, for hand-typed lines.
 */
@Component({
  selector: 'ar-catalogue-item',
  imports: [ArBarcodeScanner, ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'showing.set(false)',
  },
  template: `
    <div class="ci__row">
      <input
        #box
        class="ar-field__input"
        type="search"
        autocomplete="off"
        [placeholder]="placeholder()"
        aria-label="Item name"
        [value]="value()"
        (focus)="open()"
        (blur)="closeSoon()"
        (input)="onInput($any($event.target).value)"
        (keydown.enter)="enter($any($event.target).value); $event.preventDefault()"
      />
      @if (scannable()) {
        <button
          type="button"
          class="ci__scan"
          aria-label="Scan a barcode with the camera"
          title="Scan a barcode"
          (click)="scanning.set(true)"
        >
          <ar-icon name="camera" [size]="16" />
        </button>
      }
    </div>
    @if (scanning()) {
      <ar-barcode-scanner (scanned)="scanned($event)" (closed)="scanning.set(false)" />
    }
    @if (showing()) {
      <div
        class="ci__menu"
        [style.top.px]="pos().top"
        [style.left.px]="pos().left"
        [style.min-width.px]="pos().width"
      >
        @if (miss(); as m) {
          <p class="ci__note">{{ m }}</p>
        }
        @if (searching() && !matches().length) {
          <p class="ci__note">Searching…</p>
        }
        @for (p of matches(); track p.id) {
          <button type="button" class="ci__item" (mousedown)="pick(p)">
            <span class="ci__name">{{ p.name }}</span>
            <span class="ar-mono">{{ p.partNumber }}</span>
            <span class="ci__price">{{ money(p.listPriceInPaise ?? 0) }}</span>
          </button>
        } @empty {
          @if (!searching()) {
            <p class="ci__note">
              {{
                allowCreate()
                  ? 'No item matches.'
                  : 'No item matches. Type the item number and description.'
              }}
            </p>
          }
        }
        @if (allowCreate() && !searching()) {
          <button type="button" class="ci__item ci__new" (mousedown)="create()">
            <span class="ci__name"
              >+ Add {{ value().trim() ? '"' + value().trim() + '"' : 'a new item' }} to the
              catalogue</span
            >
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      min-width: 0;
    }
    .ci__row {
      display: flex;
      gap: var(--ar-space-1);
    }
    input {
      width: 100%;
    }
    .ci__scan {
      flex: none;
      padding: 0 var(--ar-space-2);
      background: none;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      color: var(--ar-ink-600);
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      cursor: pointer;
    }
    /* Fixed to the page under the box, so a table cell or a scrolling card cannot cut it off. */
    .ci__menu {
      position: fixed;
      z-index: var(--ar-z-top);
      width: max-content;
      max-width: min(520px, 90vw);
      padding: var(--ar-space-1);
      max-height: 280px;
      overflow-y: auto;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      box-shadow: var(--ar-shadow-pop);
    }
    .ci__item {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      gap: var(--ar-space-2h);
      align-items: baseline;
      width: 100%;
      padding: var(--ar-space-2) var(--ar-space-2);
      text-align: left;
      background: none;
      border: 0;
      cursor: pointer;
      border-radius: var(--ar-radius-control);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-800);
    }
    .ci__item:hover,
    .ci__item:focus-visible {
      background: var(--ar-bg-100);
      outline: none;
    }
    .ci__name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }
    .ci__price {
      font-variant-numeric: tabular-nums;
      color: var(--ar-ink-600);
    }
    .ci__new {
      grid-template-columns: 1fr;
      margin-top: var(--ar-space-0h);
      border-top: 1px solid var(--ar-line-200);
      border-radius: 0;
      color: var(--ar-blue-500);
    }
    .ci__note {
      margin: 0;
      padding: var(--ar-space-2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
  `,
})
export class ArCatalogueItem {
  private readonly catalogue = inject(CatalogueSearch);

  readonly value = input('');
  readonly placeholder = input('Search the catalogue');
  /** Offer "Add … to the catalogue" under the matches. */
  readonly allowCreate = input(false);
  /** Show the camera button. A handheld scanner needs no button: it types the code and presses Enter. */
  readonly scannable = input(true);
  /** The person chose to add a new item; carries what they typed. */
  readonly createNew = output<string>();
  /** The name as typed. */
  readonly typed = output<string>();
  /** The catalogue product chosen. */
  readonly picked = output<ProductDto>();

  protected readonly money = (paise: number) => inr(paise);
  protected readonly showing = signal(false);
  protected readonly scanning = signal(false);
  protected readonly miss = signal<string | null>(null);
  protected readonly matches = signal<ProductDto[]>([]);
  protected readonly searching = signal(false);
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  /** Where the menu sits: just under the box. */
  protected readonly pos = signal({ top: 0, left: 0, width: 0 });

  private place(): void {
    const r = this.box()?.nativeElement.getBoundingClientRect();
    if (r) this.pos.set({ top: r.bottom + 4, left: r.left, width: r.width });
  }

  /** The page or a table scrolled while the menu is open: keep it under the box. */
  @HostListener('window:resize')
  protected follow(): void {
    if (this.showing()) this.place();
  }

  constructor() {
    // Scrolls inside cards and grids do not bubble to window: listen in the capture phase.
    const onScroll = () => this.follow();
    window.addEventListener('scroll', onScroll, true);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('scroll', onScroll, true));
  }

  private timer?: ReturnType<typeof setTimeout>;
  private seq = 0;

  protected open(): void {
    if (this.catalogue.blocked() && !this.allowCreate()) return;
    this.place();
    this.showing.set(true);
    this.matches.set([]);
    void this.search(this.value());
  }

  protected closeSoon(): void {
    // Late enough for a click on an item to land first.
    setTimeout(() => this.showing.set(false), 150);
  }

  protected onInput(value: string): void {
    this.typed.emit(value);
    if (this.catalogue.blocked()) return;
    this.place();
    this.showing.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.search(value), 250);
  }

  /** Enter, which is how a handheld scanner ends a code: a barcode or part number match is picked straight away. */
  protected async enter(code: string): Promise<void> {
    if (!code.trim() || this.catalogue.blocked()) return;
    const hit = await this.catalogue.byBarcode(code);
    if (hit) this.pick(hit);
  }

  protected async scanned(code: string): Promise<void> {
    this.scanning.set(false);
    const hit = await this.catalogue.byBarcode(code);
    if (hit) {
      this.miss.set(null);
      this.pick(hit);
      return;
    }
    this.miss.set('No item has the barcode ' + code + '.');
    this.place();
    this.showing.set(true);
  }

  protected pick(p: ProductDto): void {
    this.miss.set(null);
    this.showing.set(false);
    this.picked.emit(p);
  }

  protected create(): void {
    this.showing.set(false);
    this.createNew.emit(this.value().trim());
  }

  private async search(term: string): Promise<void> {
    const seq = ++this.seq;
    this.searching.set(true);
    const found = await this.catalogue.search(term);
    if (seq !== this.seq) return;
    this.matches.set(found);
    this.searching.set(false);
    if (this.catalogue.blocked()) this.showing.set(false);
  }
}
