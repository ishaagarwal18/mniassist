import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetDocumentKind {
  Manual = 0,
  Drawing = 1,
  ProgramBackup = 2,
  Photo = 3,
  Other = 4,
}

export const assetDocumentKindOptions = mapEnumToOptions(AssetDocumentKind);
