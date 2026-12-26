import { Rest, RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export interface DocumentPostingForm {
  postInvoices: boolean;
  receivablesAccountId?: string | null;
  salesAccountId?: string | null;
  outputTaxAccountId?: string | null;
  postBills: boolean;
  payablesAccountId?: string | null;
  purchasesAccountId?: string | null;
  inputTaxAccountId?: string | null;
  postPayments?: boolean;
  bankAccountId?: string | null;
  tdsAccountId?: string | null;
}

export interface DocumentPostingSettingsDto extends DocumentPostingForm {
  /** The workspace's active accounts, to choose from. */
  accounts: { id: string; code: string; name: string }[];
}

/** Whether issued sales invoices and approved vendor bills post journal entries, and the accounts they use. */
@Injectable({ providedIn: 'root' })
export class DocumentPostingService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, DocumentPostingSettingsDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/document-posting',
      },
      { apiName: this.apiName, ...config },
    );

  update = (input: DocumentPostingForm, config?: Partial<Rest.Config>) =>
    this.restService.request<any, DocumentPostingSettingsDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/document-posting',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
