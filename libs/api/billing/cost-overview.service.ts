import type { Rest } from '@abp/ng.core';
import { RestService } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

import type { PricingCategory } from '../messaging/pricing-category.enum';

export interface CostByDayDto {
  /** The Indian calendar day. */
  day: string;
  billedInPaise: number;
  messageCount: number;
}

export interface CostByCategoryDto {
  category: PricingCategory;
  messageCount: number;
  freeMessageCount: number;
  billedInPaise: number;
}

export interface CostByChannelDto {
  channelId: string;
  name: string;
  messageCount: number;
  billedInPaise: number;
}

export interface CostByCampaignDto {
  /** Null for messages sent outside a campaign (replies, automations and the API). */
  campaignId?: string | null;
  messageCount: number;
  billedInPaise: number;
}

/** Where a workspace's money goes: charged for messages, by day, type, number and campaign, against the period before and the wallet. */
export interface CostOverviewDto {
  periodStartUtc: string;
  periodEndUtc: string;
  messageSpendInPaise: number;
  messageCount: number;
  freeMessageCount: number;
  avoidedChargeInPaise: number;
  previousMessageSpendInPaise: number;
  previousMessageCount: number;
  subscriptionFeeInPaise: number;
  projectedMonthEndSpendInPaise?: number | null;
  walletBalanceInPaise: number;
  averageDailySpendInPaise: number;
  walletDaysLeft?: number | null;
  daily: CostByDayDto[];
  byCategory: CostByCategoryDto[];
  byChannel: CostByChannelDto[];
  byCampaign: CostByCampaignDto[];
}

/** The cost screen's data. Route follows ABP's conventional-controller naming for CostOverviewAppService. */
@Injectable({ providedIn: 'root' })
export class CostOverviewService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (fromUtc?: string, toUtc?: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CostOverviewDto>(
      {
        method: 'GET',
        url: '/api/auto-reach/cost-overview',
        params: { fromUtc, toUtc },
      },
      { apiName: this.apiName, ...config },
    );
}
