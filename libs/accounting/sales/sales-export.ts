import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { ToastService } from '@autoreach/core/ui/toast.service';
import { SalesExportFormat } from '@autoreach/api/sales/sales-enums';
import { PrintTemplate } from '@autoreach/api/business/models';
import { ArButton } from '@autoreach/ui';
import { rememberLook, rememberedLook } from '@autoreach/core/util/pdf-look';
import { blobErrorMessage, exportExtension, safeFileName } from './sales-export.logic';

/**
 * The PDF and Excel buttons of a sales record or list. `fetch` asks the server for the file in a format; the browser saves it
 * as `fileName` with the extension the answer calls for (a printable HTML page when the server could not draw the PDF).
 */
@Component({
  selector: 'ar-sales-export',
  imports: [ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (templates()) {
      <select
        class="ar-field__input se__look"
        aria-label="PDF look"
        title="The look of the PDF. What you pick stays the default for orders, quotations and invoices until you change it"
        (change)="setLook($any($event.target).value)"
      >
        <option value="" [selected]="look() === null">Default look</option>
        @for (o of looks; track o.value) {
          <option [value]="o.value" [selected]="look() === o.value">{{ o.label }}</option>
        }
      </select>
    }
    <button
      ar-button
      variant="ghost"
      icon="download"
      [disabled]="busy() !== null"
      [attr.title]="hint() + ' as a PDF'"
      (click)="get(formats.Pdf)"
    >
      {{ busy() === formats.Pdf ? 'Preparing…' : label() + 'PDF' }}
    </button>
    <button
      ar-button
      variant="ghost"
      icon="download"
      [disabled]="busy() !== null"
      [attr.title]="hint() + ' as an Excel workbook'"
      (click)="get(formats.Excel)"
    >
      {{ busy() === formats.Excel ? 'Preparing…' : label() + 'Excel' }}
    </button>
  `,
  styles: `
    :host {
      display: inline-flex;
      gap: var(--ar-space-2);
      flex-wrap: wrap;
      align-items: center;
    }
    .se__look {
      width: auto;
      min-width: 130px;
    }
  `,
})
export class ArSalesExport {
  private readonly toasts = inject(ToastService);

  readonly fetch =
    input.required<
      (format: SalesExportFormat, template?: PrintTemplate | null) => Observable<Blob>
    >();
  /** Offer a choice of PDF look for this one download (orders and invoices have them; lists do not). */
  readonly templates = input(false);
  readonly fileName = input.required<string>();
  /** Words before "PDF" / "Excel" on the buttons, e.g. "Export all as ". */
  readonly label = input('');
  /** What the buttons save, for their tooltips, e.g. "Every order the filters show". */
  readonly hint = input('Download');

  protected readonly formats = SalesExportFormat;
  protected readonly looks = [
    { value: PrintTemplate.Classic, label: 'Classic' },
    { value: PrintTemplate.Modern, label: 'Modern' },
    { value: PrintTemplate.Compact, label: 'Compact' },
  ];
  /** The look picked for this download; null is the workspace's own choice. */
  protected readonly look = signal<PrintTemplate | null>(rememberedLook());

  /** A look picked stays the default for orders, quotations and invoices until it is changed. */
  protected setLook(value: string): void {
    const look = value === '' ? null : (Number(value) as PrintTemplate);
    this.look.set(look);
    rememberLook(look);
  }
  protected readonly busy = signal<SalesExportFormat | null>(null);

  protected async get(format: SalesExportFormat): Promise<void> {
    this.busy.set(format);
    try {
      const blob = await firstValueFrom(
        this.fetch()(format, format === SalesExportFormat.Pdf ? this.look() : null),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileName(this.fileName())}.${exportExtension(blob, format)}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e: unknown) {
      this.toasts.error(await blobErrorMessage(e, 'The file could not be prepared. Try again.'));
    } finally {
      this.busy.set(null);
    }
  }
}
