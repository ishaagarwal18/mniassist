import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetNodeKind {
  Area = 0,
  Line = 1,
  Cell = 2,
  Panel = 3,
}

export const assetNodeKindOptions = mapEnumToOptions(AssetNodeKind);
