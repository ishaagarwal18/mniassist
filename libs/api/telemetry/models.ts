import type { TagState } from './tag-state.enum';

export interface GetTelemetryDevicesInput {
  assetId: string;
}

export interface GetTelemetrySeriesInput {
  tagId: string;
  fromUtc?: string | null;
  toUtc?: string | null;
}

export interface GetTelemetryTagsInput {
  assetId: string;
}

export interface IssueTelemetryDeviceInput {
  assetId: string;
  name: string;
}

export interface IssuedTelemetryDeviceDto {
  device?: TelemetryDeviceDto;
  token?: string;
}

export interface TelemetryDeviceDto {
  id?: string;
  assetId?: string;
  name?: string;
  isActive?: boolean;
  createdAtUtc?: string;
  lastSeenAtUtc?: string | null;
  revokedAtUtc?: string | null;
  agentVersion?: string | null;
}

export interface TelemetryPointDto {
  hourUtc?: string;
  count?: number;
  min?: number;
  max?: number;
  average?: number;
  last?: number;
}

export interface TelemetryTagDto {
  id?: string;
  assetId?: string;
  key?: string;
  label?: string | null;
  unit?: string | null;
  componentId?: string | null;
  isRunHours?: boolean;
  warnLow?: number | null;
  warnHigh?: number | null;
  criticalLow?: number | null;
  criticalHigh?: number | null;
  opensTicketOnCritical?: boolean;
  state?: TagState;
  stateSinceUtc?: string | null;
  lastValue?: number | null;
  lastAtUtc?: string | null;
}

export interface UpdateTelemetryTagInput {
  label?: string | null;
  unit?: string | null;
  componentId?: string | null;
  isRunHours?: boolean;
  warnLow?: number | null;
  warnHigh?: number | null;
  criticalLow?: number | null;
  criticalHigh?: number | null;
  opensTicketOnCritical?: boolean;
}
