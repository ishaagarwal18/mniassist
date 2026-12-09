import { mapEnumToOptions } from '@abp/ng.core';

export enum AssetEventKind {
  TicketOpened = 0,
  TicketClosed = 1,
  VisitCompleted = 2,
  ComponentAdded = 3,
  ComponentRemoved = 4,
  ComponentChanged = 5,
  AmcRenewed = 6,
  QrScanned = 7,
  DocumentAdded = 8,
  PartSwapped = 20,
  FirmwareUpdated = 21,
  SettingsChanged = 22,
  Note = 23,
  Alarm = 40,
  ThresholdCrossed = 41,
  ConnectorOffline = 42,
}

export const assetEventKindOptions = mapEnumToOptions(AssetEventKind);
