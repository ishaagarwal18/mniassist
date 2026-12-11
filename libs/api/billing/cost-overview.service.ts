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
/** The workspace's own monthly message budget and how much of it is used this Indian month. */
export interface CostOverviewBudgetDto {
  /** 0 when no budget is set. */
  budgetInPaise: number;
  spentThisMonthInPaise: number;
  percentUsed: number;
  /** 0 none, 1 ok, 2 warning (80% or more), 3 reached. */
  level: number;
}

/** One thing the workspace could do to spend less, or to avoid being stopped by a limit. Advice only. */
export interface CostAdviceDto {
  /** annual, smaller-plan or near-limit. */
  kind: string;
  title: string;
  text: string;
  /** 0 when the advice is not about saving. */
  savingPerYearInPaise: number;
}

/** The AI features the workspace has used this month. Not a charge: AI is part of the plan. */
export interface CostOverviewAiDto {
  callsThisMonth: number;
  /** 0 when there is no limit. */
  monthlyCap: number;
  /** By feature, most used first; the feature is a code name such as ChatbotResponder. */
  byFeature: { feature: string; calls: number }[];
}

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
  budget: CostOverviewBudgetDto;
  ai: CostOverviewAiDto;
  advice: CostAdviceDto[];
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

  /** Sets the most the workspace wants to be charged for messages in a month; 0 removes the limit. */
  setBudget = (monthlyBudgetInPaise: number, config?: Partial<Rest.Config>) =>
    this.restService.request<any, CostOverviewBudgetDto>(
      {
        method: 'POST',
        url: '/api/auto-reach/cost-overview/set-budget',
        body: { monthlyBudgetInPaise },
      },
      { apiName: this.apiName, ...config },
    );
}
