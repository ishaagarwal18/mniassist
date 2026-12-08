import { mapEnumToOptions } from '@abp/ng.core';

export enum CoexistenceSyncState {
  NotApplicable = 0,
  Pending = 1,
  Syncing = 2,
  Complete = 3,
  Failed = 4,
}

export const coexistenceSyncStateOptions = mapEnumToOptions(CoexistenceSyncState);
