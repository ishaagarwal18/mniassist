import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** A credit in the statement that looks like the payment a customer says they made. */
export interface BankMatchDto {
  claimId: string;
  invoiceNumber: string;
  customerName: string;
  amountDueInPaise: number;
  /** "Reference", "InvoiceAndAmount", "AmountOnly" or "InvoiceDifferentAmount" (a part payment or a mistake: never ticked for you). */
  basis: 'Reference' | 'InvoiceAndAmount' | 'AmountOnly' | 'InvoiceDifferentAmount';
  isSafe: boolean;
  row: number;
  creditDate?: string | null;
  amountInPaise: number;
  narration: string;
  reference?: string | null;
  /** What would still be owing if this credit were the whole payment, when it is less than the invoice (a part payment). */
  remainingInPaise?: number | null;
}

export interface BankStatementPreviewDto {
  rowsRead: number;
  credits: number;
  claimsChecked: number;
  problems: string[];
  matches: BankMatchDto[];
}

export interface ApplyBankMatchItem {
  claimId: string;
  creditDate?: string | null;
  amountInPaise: number;
  reference?: string | null;
}

/** Bank statement matching for payment claims. Routes are by ABP convention and are checked by `scripts/check-proxy-routes.mjs`. */
@Injectable({ providedIn: 'root' })
export class BankStatementMatchService {
  private readonly restService = inject(RestService);
  apiName = 'Default';

  private readonly base = '/api/auto-reach/bank-statement-match';

  /** Reads the statement (CSV text) and pairs its credits with the standing payment claims. Changes nothing. */
  preview = (input: { csv: string }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, BankStatementPreviewDto>(
      { method: 'POST', url: `${this.base}/preview`, body: input },
      { apiName: this.apiName, ...config },
    );

  /** Marks the chosen claims as found in the bank statement. Returns how many were marked. */
  apply = (input: { matches: ApplyBankMatchItem[] }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, number>(
      { method: 'POST', url: `${this.base}/apply`, body: input },
      { apiName: this.apiName, ...config },
    );
}
