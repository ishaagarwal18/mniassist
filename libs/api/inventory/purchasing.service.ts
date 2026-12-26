import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

import type { StockLotLine, StockTracking } from './inventory.service';

export interface SupplierDto {
  id: string;
  name: string;
  gstin?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  leadDays?: number | null;
  isActive: boolean;
  /** The person we deal with; phone and email reach them. */
  contactName?: string | null;
  contactDesignation?: string | null;
  /** Where goods are dispatched from; `address` is the billing address. */
  shippingAddress?: string | null;
  bankAccountName?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
  bankBranch?: string | null;
  remarks?: string | null;
  /** Not to be bought from: no new purchase orders, left out of supplier pickers. */
  isBlacklisted?: boolean;
  blacklistReason?: string | null;
}

export type SaveSupplierInput = Omit<SupplierDto, 'id'>;

export type PurchaseOrderState = 'Draft' | 'Sent' | 'PartlyReceived' | 'Received' | 'Cancelled';

export interface PurchaseOrderLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  unitCostInPaise: number;
  receivedQuantity: number;
  outstanding: number;
  /** What receiving this line needs. */
  tracking: StockTracking;
}

export interface PurchaseOrderDto {
  id: string;
  reference: string;
  supplierId: string;
  supplierName: string;
  locationId: string;
  locationName: string;
  state: PurchaseOrderState;
  expectedOn?: string | null;
  note?: string | null;
  sentAtUtc?: string | null;
  creationTime: string;
  subtotalInPaise: number;
  /** NotAsked, Waiting, Approved or Rejected: an order above the approval limit is put to the approvers instead of going out. */
  approval?: 'NotAsked' | 'Waiting' | 'Approved' | 'Rejected';
  approvalNote?: string | null;
  lines: PurchaseOrderLineDto[];
}

export interface SavePurchaseOrderInput {
  supplierId: string;
  locationId?: string | null;
  expectedOn?: string | null;
  note?: string | null;
  lines: { productId: string; quantity: number; unitCostInPaise: number }[];
}

export interface ReceivePurchaseOrderInput {
  lines: { lineId: string; quantity: number; lots?: StockLotLine[] | null }[];
  /** The supplier's invoice or delivery note number. */
  note?: string | null;
}

export interface ReorderSuggestionDto {
  productId: string;
  partNumber: string;
  name: string;
  available: number;
  onOrder: number;
  minLevel: number;
  suggested: number;
  lastCostInPaise?: number | null;
  lastSupplierId?: string | null;
  lastSupplierName?: string | null;
}

export enum SupplierListStatus {
  All = 0,
  Active = 1,
  NotInUse = 2,
  Blacklisted = 3,
}

export enum SupplierListSort {
  Name = 0,
  OutstandingHighest = 1,
  Newest = 2,
}

export interface GetSupplierListInput {
  /** Words that must each be in the name, GSTIN, phone, email or contact person. */
  filter?: string;
  status?: SupplierListStatus;
  /** Only suppliers with an unpaid bill balance. */
  withDuesOnly?: boolean;
  sort?: SupplierListSort;
  skipCount?: number;
  maxResultCount?: number;
}

export interface SupplierListItemDto extends SupplierDto {
  /** Unpaid bill balances; null when the user may not see vendor bills. */
  outstandingPayableInPaise?: number | null;
}

export interface SupplierListDto {
  totalCount: number;
  items: SupplierListItemDto[];
  /** Suppliers matching the search in each status, whatever status is picked. */
  allCount: number;
  activeCount: number;
  notInUseCount: number;
  blacklistedCount: number;
  /** Whether outstanding amounts (and the dues filter and sort) are available to this user. */
  showsDues: boolean;
}

/** Suppliers, purchase orders and reorder suggestions (re-order portal add-on). */
@Injectable({ providedIn: 'root' })
export class PurchasingService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/purchasing';

  getSuppliers = (activeOnly = false, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SupplierDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/suppliers`,
        params: { activeOnly },
      },
      { apiName: this.apiName, ...config },
    );

  /** One page of the supplier directory, searched and filtered on the server. */
  getSupplierList = (input: GetSupplierListInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SupplierListDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/supplier-list`,
        params: {
          filter: input.filter || undefined,
          status: input.status,
          withDuesOnly: input.withDuesOnly,
          sort: input.sort,
          skipCount: input.skipCount,
          maxResultCount: input.maxResultCount,
        },
      },
      { apiName: this.apiName, ...config },
    );

  createSupplier = (input: SaveSupplierInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SupplierDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/supplier`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  updateSupplier = (id: string, input: SaveSupplierInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SupplierDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/supplier`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getOrders = (openOnly = false, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `${this.base}/orders`,
        params: { openOnly },
      },
      { apiName: this.apiName, ...config },
    );

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/${id}` },
      { apiName: this.apiName, ...config },
    );

  create = (input: SavePurchaseOrderInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      { method: 'POST', headers: { Accept: 'application/json' }, url: this.base, body: input },
      { apiName: this.apiName, ...config },
    );

  update = (id: string, input: SavePurchaseOrderInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  markSent = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/mark-sent`,
      },
      { apiName: this.apiName, ...config },
    );

  approve = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/approve`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  reject = (id: string, note?: string | null, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/reject`,
        body: { note: note || null },
      },
      { apiName: this.apiName, ...config },
    );

  cancel = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      { method: 'POST', headers: { Accept: 'application/json' }, url: `${this.base}/${id}/cancel` },
      { apiName: this.apiName, ...config },
    );

  receive = (id: string, input: ReceivePurchaseOrderInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PurchaseOrderDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `${this.base}/${id}/receive`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getSuggestions = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ReorderSuggestionDto[]>(
      { method: 'GET', headers: { Accept: 'application/json' }, url: `${this.base}/suggestions` },
      { apiName: this.apiName, ...config },
    );
}
