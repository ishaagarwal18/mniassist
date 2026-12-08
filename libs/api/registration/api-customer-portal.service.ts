import { Injectable, inject } from '@angular/core';
import { RestService } from '@abp/ng.core';

import type {
  CheckoutStartDto,
  CheckoutStatusDto,
  CompleteRazorpayCheckoutInput,
} from '../billing/platform-checkout.service';

/** The header the portal's session token travels in; its own name so it never collides with the app's sign-in token. */
export const PORTAL_SESSION_HEADER = 'X-Portal-Session';

export interface PortalSession {
  token: string;
  expiresAtUtc: string;
}

export interface PortalNumber {
  displayPhoneNumber: string;
  verifiedName: string;
  quality: string;
  state: string;
  throughputMps: number;
  isCoexistence: boolean;
}

export interface PortalKey {
  id: string;
  name: string;
  prefix: string;
  createdAtUtc: string;
  lastUsedAtUtc?: string | null;
  revokedAtUtc?: string | null;
}

/** A key just made: its secret is here once and nowhere again. */
export interface PortalCreatedKey extends PortalKey {
  secret: string;
}

export interface PortalWalletTransaction {
  occurredAtUtc: string;
  type: string;
  amountInPaise: number;
  balanceAfterInPaise: number;
  description?: string | null;
}

export interface PortalUsage {
  fromUtc: string;
  toUtc: string;
  billableMessages: number;
  totalBilledInPaise: number;
  categories: { category: string; messages: number; billedInPaise: number }[];
  byKey: { keyId?: string | null; name: string; messages: number; billedInPaise: number }[];
}

export interface PortalWebhook {
  id: string;
  url: string;
  isEnabled: boolean;
  events: string[];
}

export interface PortalInvoice {
  id: string;
  number: string;
  /** "issued", "paid" or "credited". */
  state: string;
  periodStartUtc: string;
  periodEndUtc: string;
  issuedAtUtc?: string | null;
  dueAtUtc?: string | null;
  paidAtUtc?: string | null;
  totalInPaise: number;
  currencyCode: string;
}

export interface PortalCreatedWebhook extends PortalWebhook {
  /** Shown once, here; the customer verifies X-AutoReach-Signature-256 with it. */
  signingSecret: string;
}

export interface PortalOverview {
  businessName: string;
  /** "active", "suspended" or "being set up". */
  status: string;
  statusMessage?: string | null;
  canSend: boolean;
  canManageKeys: boolean;
  numbers: PortalNumber[];
  wallet: {
    balanceInPaise: number;
    availableInPaise: number;
    transactions: PortalWalletTransaction[];
  };
  usage: PortalUsage;
  keys: PortalKey[];
  webhooks: PortalWebhook[];
  invoices: PortalInvoice[];
}

/**
 * The customer's own portal for an API-only account. Signed in by an emailed code; the session then goes in its own header.
 * Nothing here uses the AutoReach app's sign-in.
 */
@Injectable({ providedIn: 'root' })
export class ApiCustomerPortalService {
  private readonly rest = inject(RestService);

  requestCode = (email: string) =>
    this.rest.request<unknown, void>(
      { method: 'POST', url: '/api/v1/portal/code', body: { email } },
      { apiName: 'default', skipHandleError: true },
    );

  signIn = (email: string, code: string) =>
    this.rest.request<unknown, PortalSession>(
      { method: 'POST', url: '/api/v1/portal/sign-in', body: { email, code } },
      { apiName: 'default', skipHandleError: true },
    );

  signOut = (token: string) =>
    this.rest.request<unknown, void>(
      {
        method: 'POST',
        url: '/api/v1/portal/sign-out',
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  getOverview = (token: string) =>
    this.rest.request<void, PortalOverview>(
      {
        method: 'GET',
        url: '/api/v1/portal/overview',
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  createKey = (token: string, name: string) =>
    this.rest.request<unknown, PortalCreatedKey>(
      {
        method: 'POST',
        url: '/api/v1/portal/keys',
        body: { name },
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  downloadInvoice = (token: string, id: string) =>
    this.rest.request<void, Blob>(
      {
        method: 'GET',
        url: `/api/v1/portal/invoices/${id}/pdf`,
        responseType: 'blob',
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  startTopUp = (token: string, amountInPaise: number) =>
    this.rest.request<unknown, CheckoutStartDto>(
      {
        method: 'POST',
        url: '/api/v1/portal/top-ups',
        body: { amountInPaise },
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  completeTopUp = (token: string, input: CompleteRazorpayCheckoutInput) =>
    this.rest.request<unknown, CheckoutStatusDto>(
      {
        method: 'POST',
        url: '/api/v1/portal/top-ups/razorpay/complete',
        body: input,
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  createWebhook = (token: string, input: { url: string; name?: string; events: string[] }) =>
    this.rest.request<unknown, PortalCreatedWebhook>(
      {
        method: 'POST',
        url: '/api/v1/portal/webhooks',
        body: input,
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  setWebhookEnabled = (token: string, id: string, enabled: boolean) =>
    this.rest.request<unknown, void>(
      {
        method: 'PUT',
        url: `/api/v1/portal/webhooks/${id}/enabled`,
        body: { enabled },
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  deleteWebhook = (token: string, id: string) =>
    this.rest.request<unknown, void>(
      {
        method: 'DELETE',
        url: `/api/v1/portal/webhooks/${id}`,
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );

  revokeKey = (token: string, id: string) =>
    this.rest.request<unknown, void>(
      {
        method: 'DELETE',
        url: `/api/v1/portal/keys/${id}`,
        headers: { [PORTAL_SESSION_HEADER]: token },
      },
      { apiName: 'default', skipHandleError: true },
    );
}
