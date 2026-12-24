import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { PrintTemplate } from '@autoreach/api/business/models';
import { SalesExportFormat } from '@autoreach/api/sales/sales-enums';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArSalesExport } from './sales-export';

@Component({
  imports: [ArSalesExport],
  template: `<ar-sales-export [fetch]="fetch" fileName="INV-1" [templates]="templates()" />`,
})
class Host {
  readonly templates = signal(true);
  readonly fetch = vi.fn((_format: SalesExportFormat, _template?: PrintTemplate | null) =>
    of(new Blob(['x'], { type: 'application/pdf' })),
  );
}

function setup() {
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [{ provide: ToastService, useValue: { error: vi.fn() } }],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  // The browser's download: not under test.
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  return fixture;
}

const buttons = (root: HTMLElement) => Array.from(root.querySelectorAll('button'));

describe('the PDF look on a single download', () => {
  it('uses the workspace look until one is picked, then asks for that one', async () => {
    const fixture = setup();
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector('select') as HTMLSelectElement;
    expect(select.options.length).toBe(4); // default + the three looks

    buttons(el)[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.fetch).toHaveBeenLastCalledWith(SalesExportFormat.Pdf, null);

    select.value = String(PrintTemplate.Modern);
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    buttons(el)[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.fetch).toHaveBeenLastCalledWith(
      SalesExportFormat.Pdf,
      PrintTemplate.Modern,
    );
  });

  it('never sends a look with the Excel workbook', async () => {
    const fixture = setup();
    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector('select') as HTMLSelectElement;
    select.value = String(PrintTemplate.Compact);
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    buttons(el)[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.fetch).toHaveBeenLastCalledWith(SalesExportFormat.Excel, null);
  });

  it('offers no choice where the document has no looks (lists)', () => {
    const fixture = setup();
    fixture.componentInstance.templates.set(false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('select')).toBeNull();
  });
});
