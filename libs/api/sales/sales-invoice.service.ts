import { Rest, RestService, PagedResultDto } from '@abp/ng.core';
import type { PrintTemplate } from '@autoreach/api/business/models';
import { Injectable, inject } from '@angular/core';
import { SalesExportFormat } from './sales-enums';
import type { SendSalesOrderResultDto } from './sales-order.models';
import type {
  CreateSalesInvoiceDto,
  GetSalesInvoicesInput,
  RecordSalesInvoicePaymentDto,
  SalesInvoiceDto,
  SendSalesInvoiceInput,
} from './sales-invoice.models';

@Injectable({
  providedIn: 'root',
})
export class SalesInvoiceService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  getList = (input: GetSalesInvoicesInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<SalesInvoiceDto>>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/sales-invoice',
        params: {
          filter: input.filter,
          status: input.status,
          kind: input.kind,
          customerId: input.customerId,
          customerAccountId: input.customerAccountId,
          salesOrderId: input.salesOrderId,
          sorting: input.sorting,
          skipCount: input.skipCount,
          maxResultCount: input.maxResultCount,
        },
      },
      { apiName: this.apiName, ...config },
    );

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/${id}`,
      },
      { apiName: this.apiName, ...config },
    );

  create = (input: CreateSalesInvoiceDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/sales-invoice',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  createFromSalesOrder = (salesOrderId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/from-sales-order/${salesOrderId}`,
      },
      { apiName: this.apiName, ...config },
    );

  createFromChallan = (challanId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/from-challan/${challanId}`,
      },
      { apiName: this.apiName, ...config },
    );

  issue = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/${id}/issue`,
      },
      { apiName: this.apiName, ...config },
    );

  recordPayment = (
    id: string,
    input: RecordSalesInvoicePaymentDto,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/${id}/record-payment`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  cancel = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SalesInvoiceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/sales-invoice/${id}/cancel`,
      },
      { apiName: this.apiName, ...config },
    );

  /** Sends the invoice's PDF to the chosen contacts on WhatsApp and/or by email; the result says what each channel did. */
  send = (id: string, input: SendSalesInvoiceInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SendSalesOrderResultDto>(
      {
        method: 'POST',
        url: `/api/auto-reach/sales-invoice/${id}/send`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** The sales invoice as its printed PDF, or an Excel workbook of it and its lines. */
  download = (
    id: string,
    format: SalesExportFormat,
    template?: PrintTemplate | null,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, Blob>(
      {
        method: 'POST',
        responseType: 'blob',
        headers: { Accept: 'application/octet-stream' },
        url: `/api/auto-reach/sales-invoice/${id}/download`,
        params: template == null ? { format } : { format, template },
      },
      { apiName: this.apiName, ...config },
    );

  /** Every invoice the filters match (paging ignored), as a PDF register or an Excel workbook. */
  export = (
    input: Omit<GetSalesInvoicesInput, 'maxResultCount' | 'skipCount' | 'sorting'>,
    format: SalesExportFormat,
    config?: Partial<Rest.Config>,
  ) =>
    this.restService.request<any, Blob>(
      {
        method: 'POST',
        responseType: 'blob',
        headers: { Accept: 'application/octet-stream' },
        url: '/api/auto-reach/sales-invoice/export',
        params: { format },
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
