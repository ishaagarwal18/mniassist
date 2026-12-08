import type { SecurityPolicyDto, UpdateSecurityPolicyDto } from './models';
import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class SecurityPolicyService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, SecurityPolicyDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/security-policy',
      },
      { apiName: this.apiName, ...config },
    );

  update = (input: UpdateSecurityPolicyDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SecurityPolicyDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/security-policy',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** The workspace's IP allow-list and the address this request came from. */
  getIpAllowList = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, IpAllowListDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/security-policy/ip-allow-list',
      },
      { apiName: this.apiName, ...config },
    );

  /** Saves the list; refused when it would shut out the address saving it. Blank turns it off. */
  setIpAllowList = (input: { entries: string }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IpAllowListDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/security-policy/set-ip-allow-list',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}

export interface IpAllowListDto {
  entries: string;
  count: number;
  yourAddress?: string | null;
  /** False on the host: the platform team has no list and is never limited. */
  available: boolean;
}
