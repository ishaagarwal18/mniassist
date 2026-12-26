import { EnquiryItemDto } from '@autoreach/api/pipeline/models';
import { QuoteRow, blankRow } from './quote-pricing';

/** One product asked for on an enquiry, as it is typed on the form. */
export interface ItemRow {
  key: number;
  /** The product's name, picked from the catalogue or typed. */
  name: string;
  partNumber: string;
  quantity: string;
  unit: string;
  productId: string | null;
}

export const blankItem = (key: number): ItemRow => ({
  key,
  name: '',
  partNumber: '',
  quantity: '1',
  unit: 'no',
  productId: null,
});

/** The rows to save: those with a name and a quantity above zero, in order. */
export function itemsPayload(rows: readonly ItemRow[]): EnquiryItemDto[] {
  return rows
    .filter((r) => r.name.trim() && Number(r.quantity) > 0)
    .map((r, i) => ({
      order: i + 1,
      partNumber: r.partNumber.trim() || null,
      description: r.name.trim(),
      quantity: Number(r.quantity),
      unit: r.unit.trim() || 'no',
      productId: r.productId,
    }));
}

/** Rows for the enquiry form from the items an enquiry has. */
export function itemRowsFrom(items: readonly EnquiryItemDto[], firstKey: number): ItemRow[] {
  return items.map((i, n) => ({
    key: firstKey + n,
    name: i.description ?? '',
    partNumber: i.partNumber ?? '',
    quantity: String(i.quantity ?? 1),
    unit: i.unit ?? 'no',
    productId: i.productId ?? null,
  }));
}

/** A quotation's starting lines from the products the customer asked for: ready to be priced. */
export function quoteRowsFromItems(items: readonly EnquiryItemDto[], firstKey: number): QuoteRow[] {
  return items.map((i, n) => ({
    ...blankRow(firstKey + n),
    partName: i.description ?? '',
    partNumber: i.partNumber ?? '',
    description: i.description ?? '',
    quantity: String(i.quantity ?? 1),
    unit: i.unit ?? 'no',
  }));
}
