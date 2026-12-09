import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetActionKind {
  ResolveBreakdown = 0,
  MigrateParts = 1,
  RenewAmc = 2,
  ServiceDue = 3,
  CalibrationDue = 4,
  AddCover = 5,
  CheckComponents = 6,
  InvestigateAlarm = 7,
}

export const assetActionKindOptions = mapEnumToOptions(AssetActionKind);
