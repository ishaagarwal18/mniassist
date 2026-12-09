import type {
  GetTelemetryDevicesInput,
  GetTelemetrySeriesInput,
  GetTelemetryTagsInput,
  IssueTelemetryDeviceInput,
  IssuedTelemetryDeviceDto,
  TelemetryDeviceDto,
  TelemetryPointDto,
  TelemetryTagDto,
  UpdateTelemetryTagInput,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class TelemetryService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  deleteTag = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'DELETE',
        url: `/api/auto-reach/telemetry/${id}/tag`,
      },
      { apiName: this.apiName, ...config },
    );

  getDevices = (input: GetTelemetryDevicesInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TelemetryDeviceDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/telemetry/devices',
        params: { assetId: input.assetId },
      },
      { apiName: this.apiName, ...config },
    );

  getSeries = (input: GetTelemetrySeriesInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TelemetryPointDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/telemetry/series',
        params: { tagId: input.tagId, fromUtc: input.fromUtc, toUtc: input.toUtc },
      },
      { apiName: this.apiName, ...config },
    );

  getTags = (input: GetTelemetryTagsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TelemetryTagDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/telemetry/tags',
        params: { assetId: input.assetId },
      },
      { apiName: this.apiName, ...config },
    );

  issueDevice = (input: IssueTelemetryDeviceInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, IssuedTelemetryDeviceDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/telemetry/issue-device',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  revokeDevice = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'POST',
        url: `/api/auto-reach/telemetry/${id}/revoke-device`,
      },
      { apiName: this.apiName, ...config },
    );

  updateTag = (id: string, input: UpdateTelemetryTagInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, TelemetryTagDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/telemetry/${id}/tag`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
