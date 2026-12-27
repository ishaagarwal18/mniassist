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

/** A customer saying they already paid an invoice that still shows as unpaid. "Pending" while the payment is being looked for, "NotReceived" once the days given are over. */
export interface PaymentClaimDto {
  id: string;
  verifyUntil: string;
  paidOn?: string | null;
  amountInPaise?: number | null;
  reference?: string | null;
  note?: string | null;
  status: 'Pending' | 'NotReceived';
  creationTime: string;
  /** A credit in an uploaded bank statement was confirmed as this payment; the reminders keep waiting a while longer. */
  foundInBank?: boolean;
  bankCreditOn?: string | null;
  bankAmountInPaise?: number | null;
  bankReference?: string | null;
}

/** A problem a customer raised about an overdue invoice. A dispute or a wrong contact holds its reminders until resolved. */
export type PaymentIssueKind = 'Dispute' | 'WrongContact' | 'BankDetails';

export interface PaymentIssueDto {
  id: string;
  issue: PaymentIssueKind;
  note?: string | null;
  holdsReminders: boolean;
  creationTime: string;
}

export interface RaisePaymentIssueInput {
  kind: 'erp' | 'sales';
  invoiceId: string;
  issue: PaymentIssueKind;
  note?: string | null;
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
  claim?: PaymentClaimDto | null;
  /** The newest problem the customer raised about the invoice that is still open. */
  issue?: PaymentIssueDto | null;
  /** The customer the invoice belongs to, which a schedule can be assigned to. */
  customerId: string;
  /** The contact's own risk_tier attribute where set, otherwise worked out from what is overdue. */
  riskTier: 'low' | 'medium' | 'high';
  riskReason?: string | null;
  /** The schedule assigned to this invoice or its customer; absent for the standard one. */
  scheduleName?: string | null;
  scheduleScope?: 'invoice' | 'customer' | null;
  scheduleAssignmentId?: string | null;
}

export interface RecordPaymentClaimInput {
  kind: 'erp' | 'sales';
  invoiceId: string;
  verifyDays?: number | null;
  paidOn?: string | null;
  amountInPaise?: number | null;
  reference?: string | null;
  note?: string | null;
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

  recordClaim = (input: RecordPaymentClaimInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PaymentClaimDto>(
      { method: 'POST', url: `${this.base}/record-claim`, body: input },
      { apiName: this.apiName, ...config },
    );

  raiseIssue = (input: RaisePaymentIssueInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PaymentIssueDto>(
      { method: 'POST', url: `${this.base}/raise-issue`, body: input },
      { apiName: this.apiName, ...config },
    );

  resolveIssue = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/${id}/resolve-issue` },
      { apiName: this.apiName, ...config },
    );

  cancelClaim = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      { method: 'POST', url: `${this.base}/${id}/cancel-claim` },
      { apiName: this.apiName, ...config },
    );
}
