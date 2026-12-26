import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export type PartLifecycle =
  'Active' | 'NotRecommendedForNewDesign' | 'LastTimeBuy' | 'EndOfLife' | 'Obsolete';
export type PartDocumentType =
  'Datasheet' | 'WiringDiagram' | 'Drawing' | 'Manual' | 'Certificate' | 'Other';

export interface PartDetailsDto {
  productId: string;
  partNumber: string;
  name: string;
  unit: string;
  lifecycle: PartLifecycle;
  replacementProductId?: string | null;
  replacementPartNumber?: string | null;
  barcode?: string | null;
  manufacturerPartNumber?: string | null;
  notes?: string | null;
  variantOfProductId?: string | null;
  variantOfPartNumber?: string | null;
  variantLabel?: string | null;
  variants: {
    productId: string;
    partNumber: string;
    name: string;
    label?: string | null;
    available: number;
  }[];
  group?: string | null;
  conversions: { id: string; unit: string; factor: number }[];
  alternates: {
    id: string;
    alternateProductId: string;
    partNumber: string;
    name: string;
    note?: string | null;
    /** On hand across locations. */
    available: number;
  }[];
  documents: { id: string; type: PartDocumentType; title: string; url: string }[];
}

export interface BarcodeHitDto {
  productId: string;
  partNumber: string;
  name: string;
  onHand: number;
  available: number;
}

export interface ItemGroupDto {
  group: string;
  parts: number;
  available: number;
  sample: string[];
}

export interface LabelDto {
  title: string;
  /** The ZPL to send to a Zebra printer. */
  zpl: string;
}

/** Part details, unit conversions, alternates, documents, barcode lookup and labels. */
@Injectable({ providedIn: 'root' })
export class PartDetailsService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/part-details';

  private call<T>(
    method: 'GET' | 'POST',
    url: string,
    body?: unknown,
    params?: Record<string, unknown>,
    config?: Partial<Rest.Config>,
  ) {
    return this.restService.request<any, T>(
      { method, headers: { Accept: 'application/json' }, url: `${this.base}${url}`, body, params },
      { apiName: this.apiName, ...config },
    );
  }

  get = (productId: string, config?: Partial<Rest.Config>) =>
    this.call<PartDetailsDto>('GET', `/${productId}`, undefined, undefined, config);

  save = (
    productId: string,
    input: {
      lifecycle: PartLifecycle;
      replacementProductId?: string | null;
      barcode?: string | null;
      manufacturerPartNumber?: string | null;
      notes?: string | null;
      /** Always applied: the base part this is a variant of, or null. */
      variantOfProductId?: string | null;
      variantLabel?: string | null;
    },
    config?: Partial<Rest.Config>,
  ) => this.call<PartDetailsDto>('POST', `/${productId}/save`, input, undefined, config);

  addConversion = (
    productId: string,
    input: { unit: string; factor: number },
    config?: Partial<Rest.Config>,
  ) => this.call<PartDetailsDto>('POST', `/${productId}/add-conversion`, input, undefined, config);

  removeConversion = (productId: string, conversionId: string, config?: Partial<Rest.Config>) =>
    this.call<PartDetailsDto>(
      'POST',
      `/${productId}/remove-conversion`,
      undefined,
      { conversionId },
      config,
    );

  addAlternate = (
    productId: string,
    input: { alternateProductId: string; note?: string | null },
    config?: Partial<Rest.Config>,
  ) => this.call<PartDetailsDto>('POST', `/${productId}/add-alternate`, input, undefined, config);

  removeAlternate = (productId: string, alternateId: string, config?: Partial<Rest.Config>) =>
    this.call<PartDetailsDto>(
      'POST',
      `/${productId}/remove-alternate`,
      undefined,
      { alternateId },
      config,
    );

  addDocument = (
    productId: string,
    input: { type: PartDocumentType; title: string; url: string },
    config?: Partial<Rest.Config>,
  ) => this.call<PartDetailsDto>('POST', `/${productId}/add-document`, input, undefined, config);

  removeDocument = (productId: string, documentId: string, config?: Partial<Rest.Config>) =>
    this.call<PartDetailsDto>(
      'POST',
      `/${productId}/remove-document`,
      undefined,
      { documentId },
      config,
    );

  getGroups = (config?: Partial<Rest.Config>) =>
    this.call<ItemGroupDto[]>('GET', '/groups', undefined, undefined, config);

  getByBarcode = (code: string, config?: Partial<Rest.Config>) =>
    this.call<BarcodeHitDto | null>('GET', '/by-barcode', undefined, { code }, config);

  getPartLabel = (productId: string, config?: Partial<Rest.Config>) =>
    this.call<LabelDto>('GET', `/${productId}/part-label`, undefined, undefined, config);

  getBinLabel = (binId: string, config?: Partial<Rest.Config>) =>
    this.call<LabelDto>('GET', '/bin-label', undefined, { binId }, config);
}
