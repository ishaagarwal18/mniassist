import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetHealthBand {
  AtRisk = 0,
  Watch = 1,
  Good = 2,
}

export const assetHealthBandOptions = mapEnumToOptions(AssetHealthBand);
