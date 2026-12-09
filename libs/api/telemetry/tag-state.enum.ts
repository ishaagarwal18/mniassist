import { mapEnumToOptions } from '@abp/ng.core';

export enum TagState {
  Unknown = 0,
  Normal = 1,
  Warn = 2,
  Critical = 3,
}

export const tagStateOptions = mapEnumToOptions(TagState);
