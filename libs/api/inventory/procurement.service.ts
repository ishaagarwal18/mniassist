import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export type RequisitionState = 'Pending' | 'Approved' | 'Rejected' | 'Converted' | 'Cancelled';

export interface RequisitionLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  supplierId?: string | null;
  supplierName?: string | null;
}

export interface RequisitionDto {
  id: string;
  number: string;
  locationId: string;
  locationName: string;
  neededOn?: string | null;
  note?: string | null;
  state: RequisitionState;
  createdAtUtc: string;
  requestedByUserId?: string | null;
  decidedByUserId?: string | null;
  decidedAtUtc?: string | null;
  decisionNote?: string | null;
  purchaseOrderId?: string | null;
  lines: RequisitionLineDto[];
}

export interface CreateRequisitionInput {
  locationId?: string | null;
  neededOn?: string | null;
  note?: string | null;
  lines: { productId: string; quantity: number; supplierId?: string | null }[];
}

export type VendorReturnState = 'Draft' | 'Shipped' | 'Cancelled';

export interface VendorReturnLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  unitCostInPaise: number;
  lotNumber?: string | null;
}

export interface VendorReturnDto {
  id: string;
  number: string;
  supplierId: string;
  supplierName: string;
  locationId: string;
  locationName: string;
  reason: string;
  state: VendorReturnState;
  createdAtUtc: string;
  shippedAtUtc?: string | null;
  /** What the goods are worth to the supplier's credit, in paise. */
  valueInPaise: number;
  lines: VendorReturnLineDto[];
}

export interface CreateVendorReturnInput {
  supplierId: string;
  locationId: string;
  reason: string;
  lines: {
    productId: string;
    quantity: number;
    unitCostInPaise?: number | null;
    lotNumber?: string | null;
  }[];
}

/** Purchase requisitions and returns to suppliers. */
@Injectable({ providedIn: 'root' })
export class ProcurementService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/procurement';

  getRequisitions = (state?: RequisitionState | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/requisitions`,
        params: { state: state || undefined },
      },
      { apiName: this.apiName, ...config },
    );

  createRequisition = (input: CreateRequisitionInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/requisition`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  createRequisitionFromSuggestions = (
    input: { locationId?: string | null; note?: string | null },
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/requisition-from-suggestions`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  approveRequisition = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/approve-requisition`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  rejectRequisition = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/reject-requisition`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  cancelRequisition = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/cancel-requisition`,
      },
      { apiName: this.apiName, ...config },
    );

  convertRequisition = (id: string, supplierId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, RequisitionDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/convert-requisition`,
        body: { supplierId },
      },
      { apiName: this.apiName, ...config },
    );

  getReturns = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, VendorReturnDto[]>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/returns` },
      { apiName: this.apiName, ...config },
    );

  createReturn = (input: CreateVendorReturnInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, VendorReturnDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/return`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  shipReturn = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, VendorReturnDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/ship-return`,
      },
      { apiName: this.apiName, ...config },
    );

  cancelReturn = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, VendorReturnDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/cancel-return`,
      },
      { apiName: this.apiName, ...config },
    );
}
