import { Injectable, inject } from '@angular/core';
import { RestService, Rest } from '@abp/ng.core';
import type { ListResultDto } from '@abp/ng.core';
import { ApiCustomerNumberSource } from './api-customer-onboarding.service';

/** Where an API-only customer is. The numbers are the API's. */
export enum ApiCustomerRequestStatus {
  Received = 0,
  Reviewing = 1,
  AwaitingNumber = 2,
  MigrationPlanned = 3,
  NumberVerifying = 4,
  BillingSetup = 5,
  Active = 6,
  Suspended = 7,
  Closed = 8,
  Declined = 9,
}

export interface ApiCustomerRequest {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  countryCode: string;
  useCase: string;
  expectedMonthlyVolume: string;
  numberSource: ApiCustomerNumberSource;
  existingProviderName?: string | null;
  phoneNumber?: string | null;
  status: ApiCustomerRequestStatus;
  operatorNote?: string | null;
  creationTime: string;
  /** The internal workspace behind the customer; null until it is provisioned. */
  workspaceId?: string | null;
  provisionedAtUtc?: string | null;
  billingConfirmedAtUtc?: string | null;
  activatedAtUtc?: string | null;
  suspendedAtUtc?: string | null;
  closedAtUtc?: string | null;
  /** A live customer's wallet balance in paise. On the list only. */
  walletBalanceInPaise?: number | null;
  /** What needs the operator now. On the list only. */
  attention?: 'unreviewed' | 'wallet_low' | 'wallet_grace' | 'wallet_empty' | null;
}

export interface ApiCustomerReadinessItem {
  key: string;
  label: string;
  met: boolean;
  detail?: string | null;
}

export interface ApiCustomerReadiness {
  items: ApiCustomerReadinessItem[];
  canActivate: boolean;
}

export interface ApiCustomerStatusChange {
  from: ApiCustomerRequestStatus;
  to: ApiCustomerRequestStatus;
  action: string;
  reason?: string | null;
  byUser?: string | null;
  atUtc: string;
}

/** One of a customer's keys as listed: never the secret. */
export interface ApiCustomerKey {
  id: string;
  name: string;
  prefix: string;
  createdAtUtc: string;
  lastUsedAtUtc?: string | null;
  revokedAtUtc?: string | null;
}

/** A new key; its secret is returned this once and cannot be read again. */
export interface CreatedApiKey {
  id: string;
  name: string;
  prefix: string;
  createdAtUtc: string;
  secret?: string | null;
}

/** The operator's side of an API-only customer (platform administrators). */
@Injectable({ providedIn: 'root' })
export class ApiCustomerAdminService {
  private readonly rest = inject(RestService);

  getList = (status?: ApiCustomerRequestStatus, config?: Partial<Rest.Config>) =>
    this.rest.request<void, ListResultDto<ApiCustomerRequest>>(
      {
        method: 'GET',
        url: '/api/auto-reach/api-customer-onboarding-admin',
        params: status === undefined ? {} : { status },
      },
      { apiName: 'default', ...config },
    );

  review = (id: string, input: { status: ApiCustomerRequestStatus; note?: string | null }) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/review`,
        body: input,
      },
      { apiName: 'default' },
    );

  provisionWorkspace = (id: string) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/provision-workspace`,
      },
      { apiName: 'default' },
    );

  confirmBilling = (id: string) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/confirm-billing`,
      },
      { apiName: 'default' },
    );

  getReadiness = (id: string, config?: Partial<Rest.Config>) =>
    this.rest.request<void, ApiCustomerReadiness>(
      { method: 'GET', url: `/api/auto-reach/api-customer-onboarding-admin/${id}/readiness` },
      { apiName: 'default', ...config },
    );

  issueKey = (id: string, input: { name: string }) =>
    this.rest.request<unknown, CreatedApiKey>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/issue-key`,
        body: input,
      },
      { apiName: 'default' },
    );

  getKeys = (id: string, config?: Partial<Rest.Config>) =>
    this.rest.request<void, ApiCustomerKey[]>(
      { method: 'GET', url: `/api/auto-reach/api-customer-onboarding-admin/${id}/keys` },
      { apiName: 'default', ...config },
    );

  revokeKey = (id: string, keyId: string) =>
    this.rest.request<unknown, void>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/revoke-key/${keyId}`,
      },
      { apiName: 'default' },
    );

  activate = (id: string) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      { method: 'POST', url: `/api/auto-reach/api-customer-onboarding-admin/${id}/activate` },
      { apiName: 'default' },
    );

  suspend = (id: string, input: { reason: string }) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/suspend`,
        body: input,
      },
      { apiName: 'default' },
    );

  reactivate = (id: string) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      { method: 'POST', url: `/api/auto-reach/api-customer-onboarding-admin/${id}/reactivate` },
      { apiName: 'default' },
    );

  close = (id: string, input: { reason: string }) =>
    this.rest.request<unknown, ApiCustomerRequest>(
      {
        method: 'POST',
        url: `/api/auto-reach/api-customer-onboarding-admin/${id}/close`,
        body: input,
      },
      { apiName: 'default' },
    );

  getHistory = (id: string, config?: Partial<Rest.Config>) =>
    this.rest.request<void, ApiCustomerStatusChange[]>(
      { method: 'GET', url: `/api/auto-reach/api-customer-onboarding-admin/${id}/history` },
      { apiName: 'default', ...config },
    );
}
