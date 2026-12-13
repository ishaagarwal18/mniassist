import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** A customer's promise to pay an invoice by a day. "Standing" until the day passes, "Broken" after it with the invoice unpaid. */
export interface PaymentPromiseDto {
  id: string;
  promisedDate: string;
  amountInPaise?: number | null;
  note?: string | null;
  status: 'Standing' | 'Broken';
  creationTime: string;
}

/** An unpaid invoice past its due date. `kind` is "erp" (synced) or "sales" (raised in the app). */
export interface OverdueInvoiceDto {
  kind: 'erp' | 'sales';
  invoiceId: string;
  number: string;
  customerName: string;
  amountDueInPaise: number;
  dueDate: string;
  daysOverdue: number;
  promise?: PaymentPromiseDto | null;
}

export interface RecordPaymentPromiseInput {
  kind: 'erp' | 'sales';
  invoiceId: string;
  promisedDate: string;
  amountInPaise?: number | null;
  note?: string | null;
}

/** Overdue invoices and the customers' promises to pay them. Routes are by ABP convention and are checked by `scripts/check-proxy-routes.mjs`. */
@Injectable({ providedIn: 'root' })
export class PaymentPromiseService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach/payment-promise';

  getOverdue = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, ListResultDto<OverdueInvoiceDto>>(
      { method: 'GET', url: `${this.base}/overdue` },
      { apiName: this.apiName, ...config },
    );

  record = (input: RecordPaymentPromiseInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PaymentPromiseDto>(
      { method: 'POST', url: `${this.base}/record`, body: input },
      { apiName: this.apiName, ...config },
    );

  cancel = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/${id}/cancel` },
      { apiName: this.apiName, ...config },
    );
}
