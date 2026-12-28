import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PartDetailsService } from '@autoreach/api/inventory/catalogue.service';
import { ProductService } from '@autoreach/api/library/product.service';

import { CatalogueSearch } from './catalogue-item';

function setup(parts: Partial<PartDetailsService>, products: Partial<ProductService>) {
  TestBed.configureTestingModule({
    providers: [
      { provide: PartDetailsService, useValue: parts },
      { provide: ProductService, useValue: products },
    ],
  });
  return TestBed.inject(CatalogueSearch);
}

describe('CatalogueSearch.byBarcode', () => {
  it('finds the product whose barcode was scanned', async () => {
    const getByBarcode = vi.fn(() => of({ productId: 'p1' }));
    const get = vi.fn(() => of({ id: 'p1', name: 'Contactor', partNumber: 'C-1' }));
    const s = setup({ getByBarcode } as never, { get } as never);
    expect((await s.byBarcode(' 8901234567890 '))?.partNumber).toBe('C-1');
    expect(getByBarcode).toHaveBeenCalledWith('8901234567890', { skipHandleError: true });
    expect(get).toHaveBeenCalledWith('p1', { skipHandleError: true });
  });

  it('returns null for an unknown code, a blank code, or a role that cannot read part details', async () => {
    const none = setup({ getByBarcode: () => of(null) } as never, {} as never);
    expect(await none.byBarcode('000')).toBeNull();
    expect(await none.byBarcode('  ')).toBeNull();
    TestBed.resetTestingModule();
    const denied = setup(
      { getByBarcode: () => throwError(() => ({ status: 403 })) } as never,
      {} as never,
    );
    expect(await denied.byBarcode('123')).toBeNull();
  });
});
