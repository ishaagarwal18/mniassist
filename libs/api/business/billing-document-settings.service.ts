import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';
import type { BillingDocumentSettingsDto, UpdateBillingDocumentSettingsInput } from './models';

@Injectable({
  providedIn: 'root',
})
export class BillingDocumentSettingsService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, BillingDocumentSettingsDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/billing-document-settings',
      },
      { apiName: this.apiName, ...config },
    );

  update = (input: UpdateBillingDocumentSettingsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, BillingDocumentSettingsDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/billing-document-settings',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
