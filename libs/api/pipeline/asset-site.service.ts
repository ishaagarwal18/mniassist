import type {
  ApplySiteBackfillInput,
  AssetNodeDto,
  AssetSiteDto,
  AssetSiteSummaryDto,
  AssetSiteTreeDto,
  CreateAssetNodeDto,
  CreateUpdateAssetSiteDto,
  GetAssetSiteListInput,
  GetSiteSummaryInput,
  MoveAssetNodeInput,
  PlaceAssetInput,
  SiteBackfillProposalDto,
  SiteBackfillResultDto,
  UpdateAssetNodeDto,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import type { PagedResultDto } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AssetSiteService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  applyBackfill = (input: ApplySiteBackfillInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, SiteBackfillResultDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site/apply-backfill',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  create = (input: CreateUpdateAssetSiteDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetSiteDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  createNode = (input: CreateAssetNodeDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetNodeDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site/node',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  delete = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'DELETE',
        url: `/api/auto-reach/asset-site/${id}`,
      },
      { apiName: this.apiName, ...config },
    );

  deleteNode = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'DELETE',
        url: `/api/auto-reach/asset-site/${id}/node`,
      },
      { apiName: this.apiName, ...config },
    );

  exportPdf = (input: GetSiteSummaryInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, Blob>(
      {
        method: 'POST',
        responseType: 'blob',
        headers: { Accept: 'application/octet-stream' },
        url: '/api/auto-reach/asset-site/export-pdf',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  get = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetSiteDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-site/${id}`,
      },
      { apiName: this.apiName, ...config },
    );

  getBackfillProposals = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, SiteBackfillProposalDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site/backfill-proposals',
      },
      { apiName: this.apiName, ...config },
    );

  getList = (input: GetAssetSiteListInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, PagedResultDto<AssetSiteDto>>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site',
        params: {
          filter: input.filter,
          accountId: input.accountId,
          skipCount: input.skipCount,
          maxResultCount: input.maxResultCount,
        },
      },
      { apiName: this.apiName, ...config },
    );

  getSummary = (input: GetSiteSummaryInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetSiteSummaryDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-site/summary',
        params: { siteId: input.siteId },
      },
      { apiName: this.apiName, ...config },
    );

  getTree = (siteId: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetSiteTreeDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-site/tree/${siteId}`,
      },
      { apiName: this.apiName, ...config },
    );

  moveNode = (id: string, input: MoveAssetNodeInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetNodeDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-site/${id}/move-node`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  placeAsset = (input: PlaceAssetInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'POST',
        url: '/api/auto-reach/asset-site/place-asset',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  update = (id: string, input: CreateUpdateAssetSiteDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetSiteDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-site/${id}`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  updateNode = (id: string, input: UpdateAssetNodeDto, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetNodeDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-site/${id}/node`,
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
