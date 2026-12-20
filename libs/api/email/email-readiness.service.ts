import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

export enum EmailCheckStatus {
  Ok = 0,
  Warn = 1,
  Fail = 2,
  Unknown = 3,
}

export interface EmailCheckDto {
  key: string;
  title: string;
  status: EmailCheckStatus;
  detail: string;
}

export interface EmailReadinessDto {
  fromAddress: string;
  domain?: string | null;
  usesSharedRelay: boolean;
  checks: EmailCheckDto[];
  contactsWithEmail: number;
  hardBounced: number;
  repeatedSoftBounce: number;
  complained: number;
  /** True when no check failed. Warnings and unknowns do not stop it being ready. */
  ready: boolean;
}

export interface EmailSeedResultDto {
  toAddress: string;
  accepted: boolean;
  error?: string | null;
}

/** Whether this workspace's email can be trusted at volume: sender-domain records, unsubscribe, bounces, and a seed-list test. */
@Injectable({
  providedIn: 'root',
})
export class EmailReadinessService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, EmailReadinessDto>(
      { method: 'GET', url: '/api/auto-reach/email-readiness' },
      { apiName: this.apiName, ...config },
    );

  sendSeedTest = (toAddresses: string[], config?: Partial<Rest.Config>) =>
    this.restService.request<{ toAddresses: string[] }, EmailSeedResultDto[]>(
      {
        method: 'POST',
        url: '/api/auto-reach/email-readiness/send-seed-test',
        body: { toAddresses },
      },
      { apiName: this.apiName, ...config },
    );
}
