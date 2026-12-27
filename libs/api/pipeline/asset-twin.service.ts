import type {
  AssetEventDto,
  AssetHealthSettingsDto,
  AssetTwinOverviewDto,
  GetAssetTimelineInput,
  GetAssetTwinInput,
  LogAssetChangeInput,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import type { PagedResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AssetTwinService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (input: GetAssetTwinInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetTwinOverviewDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin',
        params: { assetId: input.assetId },
      },
      { apiName: this.apiName, ...config },
    );

  /** The machine a QR sticker belongs to in this workspace (null asset when unknown, revoked or another workspace's). */
  getBySticker = (token: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, { assetId?: string | null }>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/by-sticker',
        params: { token },
      },
      { apiName: this.apiName, ...config },
    );

  getHealthSettings = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetHealthSettingsDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/health-settings',
      },
      { apiName: this.apiName, ...config },
    );

  getTimeline = (input: GetAssetTimelineInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<AssetEventDto>>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/timeline',
        params: {
          assetId: input.assetId,
          kind: input.kind,
          skipCount: input.skipCount,
          maxResultCount: input.maxResultCount,
        },
      },
      { apiName: this.apiName, ...config },
    );

  logChange = (input: LogAssetChangeInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetEventDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/log-change',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  recomputeHealth = (input: GetAssetTwinInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetTwinOverviewDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/recompute-health',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  setHealthSettings = (input: AssetHealthSettingsDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetHealthSettingsDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-twin/set-health-settings',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
