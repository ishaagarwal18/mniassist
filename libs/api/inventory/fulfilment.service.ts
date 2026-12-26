import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export interface PickListLineDto {
  id: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  binCode?: string | null;
  availableAtListing: number;
  pickedQuantity?: number | null;
  short: boolean;
  /** What a finished pick is holding aside until the goods ship. */
  setAsideQuantity?: number;
}

export interface PickListDto {
  id: string;
  number: string;
  reference: string;
  locationId: string;
  locationName: string;
  state: 'Open' | 'Picked' | 'Cancelled';
  createdAtUtc: string;
  pickedAtUtc?: string | null;
  lines: PickListLineDto[];
}

export interface AssemblyOrderDto {
  id: string;
  number: string;
  productId: string;
  partNumber: string;
  description: string;
  quantity: number;
  locationId: string;
  locationName: string;
  state: 'Open' | 'Completed' | 'Cancelled';
  createdAtUtc: string;
  completedAtUtc?: string | null;
  unitCostInPaise?: number | null;
  /** The batch or serial numbers the finished part came in under. */
  finishedLots?: string | null;
  components: {
    id: string;
    productId: string;
    partNumber: string;
    description: string;
    quantityPerUnit: number;
    needed: number;
    /** The batches or serials taken, once completed. */
    usedLots?: string | null;
  }[];
}

/** Pick lists and assembly orders. */
@Injectable({ providedIn: 'root' })
export class FulfilmentService {
  private restService = inject(RestService);
  apiName = 'AutoReach';
  private base = '/api/auto-reach/fulfilment';

  private call<T>(
    method: 'GET' | 'POST',
    url: string,
    body?: unknown,
    params?: Record<string, unknown>,
    config?: Partial<Rest.Config>,
  ) {
    return this.restService.request<any, T>(
      { method, headers: { Accept: 'application/json' }, url: `${this.base}/${url}`, body, params },
      { apiName: this.apiName, ...config },
    );
  }

  getPickLists = (state?: string | null, config?: Partial<Rest.Config>) =>
    this.call<PickListDto[]>('GET', 'pick-lists', undefined, state ? { state } : undefined, config);

  createPickList = (
    input: {
      reference: string;
      locationId: string;
      lines: { productId: string; quantity: number }[];
    },
    config?: Partial<Rest.Config>,
  ) => this.call<PickListDto>('POST', 'pick-list', input, undefined, config);

  completePickList = (
    id: string,
    lines: { lineId: string; pickedQuantity: number }[] | null,
    config?: Partial<Rest.Config>,
  ) => this.call<PickListDto>('POST', `${id}/complete-pick-list`, { lines }, undefined, config);

  cancelPickList = (id: string, config?: Partial<Rest.Config>) =>
    this.call<PickListDto>('POST', `${id}/cancel-pick-list`, undefined, undefined, config);

  getAssemblies = (state?: string | null, config?: Partial<Rest.Config>) =>
    this.call<AssemblyOrderDto[]>(
      'GET',
      'assemblies',
      undefined,
      state ? { state } : undefined,
      config,
    );

  createAssembly = (
    input: {
      productId: string;
      quantity: number;
      locationId: string;
      components: { productId: string; quantityPerUnit: number }[];
    },
    config?: Partial<Rest.Config>,
  ) => this.call<AssemblyOrderDto>('POST', 'assembly', input, undefined, config);

  completeAssembly = (id: string, config?: Partial<Rest.Config>) =>
    this.call<AssemblyOrderDto>('POST', `${id}/complete-assembly`, undefined, undefined, config);

  cancelAssembly = (id: string, config?: Partial<Rest.Config>) =>
    this.call<AssemblyOrderDto>('POST', `${id}/cancel-assembly`, undefined, undefined, config);
}
