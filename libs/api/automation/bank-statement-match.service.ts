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

/** Which column holds what, counted from 0; -1 means the statement has no such column. */
export interface BankColumnsDto {
  headerRow: number;
  date: number;
  narration: number;
  reference: number;
  /** A column of money coming in. -1 when the statement has one Amount column with a Dr/Cr column. */
  credit: number;
  amount: number;
  kind: number;
  /** One of the formats in `BankStatementShapeDto.dateFormats`; empty reads the usual day-first formats. */
  dateFormat?: string | null;
}

/** The statement's heading row and first rows, and the columns recognised in it. */
export interface BankStatementShapeDto {
  headerRow: number;
  columns: string[];
  sample: string[][];
  /** The columns found by their headings; null when none could be told. */
  detected?: BankColumnsDto | null;
  dateFormats: string[];
  problems: string[];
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

  /** Reads the statement's heading row and first rows and the columns recognised in it. Changes nothing. */
  inspect = (input: { csv: string }, config?: Partial<Rest.Config>) =>
    this.restService.request<any, BankStatementShapeDto>(
      { method: 'POST', url: `${this.base}/inspect`, body: input },
      { apiName: this.apiName, ...config },
    );

  /** Reads the statement (CSV text, with the columns the person chose, if any) and pairs its credits with the standing payment claims. Changes nothing. */
  preview = (
    input: { csv: string; columns?: BankColumnsDto | null },
    config?: Partial<Rest.Config>,
  ) =>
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
