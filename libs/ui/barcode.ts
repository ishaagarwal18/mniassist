import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterRenderEffect,
  input,
  viewChild,
} from '@angular/core';
import { BarcodeGenerator } from '@syncfusion/ej2-barcode-generator';

import { registerSyncfusionLicense } from '@autoreach/core/ui/syncfusion-license';

// Syncfusion checks the licence in each component's constructor, so the key has to be registered as soon as this file loads.
registerSyncfusionLicense();

let nextId = 0;

/**
 * A Code 128 barcode drawn as SVG, black on white whatever the theme, because a scanner reads contrast. Code 128 carries any
 * letters and digits, so part numbers and bin codes need no padding. The text under the bars is optional.
 */
@Component({
  selector: 'ar-barcode',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ar-bc" role="img" [attr.aria-label]="'Barcode ' + value()">
      <div #host [id]="hostId" [style.width.px]="width()" [style.height.px]="height()"></div>
    </div>
  `,
  styles: `
    .ar-bc {
      display: inline-block;
      padding: var(--ar-space-1);
      background: var(--ar-white);
      box-sizing: content-box;
    }
  `,
})
export class ArBarcode implements OnDestroy {
  readonly value = input.required<string>();
  readonly width = input(240);
  readonly height = input(80);
  readonly showText = input(true);

  protected readonly hostId = `ar-bc-${++nextId}`;
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private gen?: BarcodeGenerator;
  private drawn = '';
  private observer?: ResizeObserver;

  constructor() {
    afterRenderEffect(() => {
      this.value();
      this.width();
      this.height();
      this.showText();
      const el = this.host().nativeElement;
      if (!this.observer && typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(() => this.draw());
        this.observer.observe(el);
      }
      this.draw();
    });
  }

  private draw(): void {
    const text = this.value();
    const el = this.host().nativeElement;
    if (!el.isConnected || el.offsetWidth === 0) return;
    const key = `${this.width()}|${this.height()}|${this.showText()}|${text}`;
    if (key === this.drawn) return;
    this.gen?.destroy();
    this.gen = undefined;
    el.innerHTML = '';
    this.drawn = key;
    if (!text) return;
    this.gen = new BarcodeGenerator({
      type: 'Code128',
      value: text,
      mode: 'SVG',
      width: `${this.width()}px`,
      height: `${this.height()}px`,
      foreColor: '#000000',
      backgroundColor: '#ffffff',
      displayText: { visibility: this.showText() },
    });
    this.gen.appendTo(el);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.gen?.destroy();
  }
}
