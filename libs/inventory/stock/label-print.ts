import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ArBarcode } from '@autoreach/ui/barcode';
import { ArButton } from '@autoreach/ui/button';
import { ArDialog } from '@autoreach/ui/dialog';

/** One label: the barcode text, a heading and a line under it. */
export interface PrintLabel {
  code: string;
  title: string;
  line?: string;
}

type Layout = 'sheet' | 'small';

/**
 * Prints labels from the browser: a preview with the real barcode, then the browser's print dialog. "Sheet" puts them three across on
 * A4 (for sticker paper); "Small" makes one label per page, 50 × 25 mm, for a label printer that has a Windows driver.
 */
@Component({
  selector: 'ar-label-print',
  imports: [ArDialog, ArButton, ArBarcode],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog
      title="Print labels"
      width="min(720px, calc(100vw - 32px))"
      (dismiss)="closed.emit()"
    >
      <div class="lp__opts">
        <label>
          <input
            type="radio"
            name="lp-layout"
            [checked]="layout() === 'sheet'"
            (change)="layout.set('sheet')"
          />
          A4 sheet, three across
        </label>
        <label>
          <input
            type="radio"
            name="lp-layout"
            [checked]="layout() === 'small'"
            (change)="layout.set('small')"
          />
          Small label, 50 × 25 mm
        </label>
        <label class="lp__copies">
          Copies of each
          <input
            class="ar-field__input"
            inputmode="numeric"
            [value]="copies()"
            (input)="setCopies($any($event.target).value)"
          />
        </label>
      </div>
      <div #sheet class="lp__grid" [class.lp__grid--small]="layout() === 'small'">
        @for (l of labels(); track $index) {
          <div class="lp__label">
            <b class="lp__title">{{ l.title }}</b>
            @if (l.line) {
              <span class="lp__line">{{ l.line }}</span>
            }
            <ar-barcode [value]="l.code" [width]="layout() === 'small' ? 170 : 200" [height]="60" />
          </div>
        }
      </div>
      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Close</button>
        <button ar-button type="button" variant="primary" (click)="print()">Print</button>
      </div>
    </ar-dialog>
  `,
  styleUrl: './label-print.scss',
})
export class ArLabelPrint {
  readonly labels = input.required<readonly PrintLabel[]>();
  readonly closed = output<void>();

  protected readonly layout = signal<Layout>('sheet');
  protected readonly copies = signal('1');
  private readonly sheet = viewChild<ElementRef<HTMLElement>>('sheet');

  protected setCopies(v: string): void {
    const n = Math.floor(Number(v));
    this.copies.set(String(Number.isFinite(n) && n >= 1 ? Math.min(n, 50) : 1));
  }

  /** Copies the drawn labels into a clean window and prints it, so the page's menus and dialog are not on the paper. */
  protected print(): void {
    const labels = Array.from(
      this.sheet()?.nativeElement.querySelectorAll<HTMLElement>('.lp__label') ?? [],
    );
    if (!labels.length) return;
    const n = Number(this.copies());
    const small = this.layout() === 'small';
    const body = labels.flatMap((el) => Array.from({ length: n }, () => el.outerHTML)).join('');
    const css = small
      ? '@page{size:50mm 25mm;margin:0}.lp__label{width:50mm;height:25mm;page-break-after:always}'
      : '@page{size:A4;margin:10mm}body{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}.lp__label{break-inside:avoid;border:1px dashed #bbb}';
    const w = window.open('', '_blank', 'width=800,height=600');
    if (!w) return;
    w.document.write(
      `<!doctype html><title>Labels</title><style>body{margin:0;font-family:Arial,sans-serif}` +
        `.lp__label{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2mm;box-sizing:border-box;overflow:hidden}` +
        `.lp__title{font-size:11px}.lp__line{font-size:9px}svg{max-width:100%;height:auto}${css}</style>${body}`, // style-tokens: allow (a separate print window, no theme tokens)
    );
    w.document.close();
    w.focus();
    // The barcodes are inline SVG, so the page is ready at once; a short wait lets the styles apply.
    setTimeout(() => w.print(), 300);
  }
}
