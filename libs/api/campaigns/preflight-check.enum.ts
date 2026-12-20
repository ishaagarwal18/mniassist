import { mapEnumToOptions } from '@abp/ng.core';

export enum PreflightCheck {
  TemplateApproved = 1,
  VariablesResolve = 2,
  AudienceNotEmpty = 3,
  TierHeadroom = 4,
  WalletBalance = 5,
  AudienceEngagement = 6,
  MessageBudget = 7,
  ReplyInbox = 8,
}

export const preflightCheckOptions = mapEnumToOptions(PreflightCheck);
