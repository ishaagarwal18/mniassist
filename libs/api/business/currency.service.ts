import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';
import type {
  ConvertAmountInput,
  ConvertedAmountDto,
  UpdateWorkspaceCurrenciesInput,
  WorkspaceCurrenciesDto,
} from './models';

@Injectable({
  providedIn: 'root',
})
export class CurrencyService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceCurrenciesDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/currency',
      },
      { apiName: this.apiName, ...config },
    );

  update = (input: UpdateWorkspaceCurrenciesInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WorkspaceCurrenciesDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/currency',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  convert = (input: ConvertAmountInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, ConvertedAmountDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/currency/convert',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
