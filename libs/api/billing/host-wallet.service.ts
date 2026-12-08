import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

/** Why the platform team is adding money to a workspace's wallet by hand. */
export enum WalletCreditKind {
  /** Bank transfer, UPI, cheque: a top-up with its own tax invoice. */
  PaymentReceived = 0,
  /** Goodwill or a correction: no money received, no invoice. */
  Goodwill = 1,
}

export interface CreditWalletInput {
  amountInPaise: number;
  kind: WalletCreditKind;
  reference?: string | null;
  note: string;
}

export interface WalletCreditResultDto {
  balanceInPaise: number;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
}

@Injectable({ providedIn: 'root' })
export class HostWalletService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  credit = (workspaceId: string, input: CreditWalletInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, WalletCreditResultDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/host-wallet/credit/${workspaceId}`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
