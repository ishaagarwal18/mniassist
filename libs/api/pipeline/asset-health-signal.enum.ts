import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetHealthSignal {
  EndOfLifeParts = 0,
  OpenBreakdown = 1,
  RecentBreakdowns = 2,
  PmOverdue = 3,
  CalibrationOverdue = 4,
  NoCover = 5,
  ComponentsUnchecked = 6,
  ActiveAlarm = 7,
}

export const assetHealthSignalOptions = mapEnumToOptions(AssetHealthSignal);
