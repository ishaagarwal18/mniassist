import type {
  AssetDocumentDto,
  DownloadAssetDocumentInput,
  GetAssetDocumentsInput,
  UploadAssetDocumentInput,
} from './models';
import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AssetDocumentService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  delete = (id: string, config?: Partial<Rest.Config>) =>
    this.restService.request<any, void>(
      {
        method: 'DELETE',
        url: `/api/auto-reach/asset-document/${id}`,
      },
      { apiName: this.apiName, ...config },
    );

  setShared = (id: string, shared: boolean, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetDocumentDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: `/api/auto-reach/asset-document/${id}/set-shared`,
        body: { shared },
      },
      { apiName: this.apiName, ...config },
    );

  download = (input: DownloadAssetDocumentInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, Blob>(
      {
        method: 'POST',
        responseType: 'blob',
        headers: { Accept: 'application/octet-stream' },
        url: '/api/auto-reach/asset-document/download',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  getList = (input: GetAssetDocumentsInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetDocumentDto[]>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-document',
        params: { assetId: input.assetId },
      },
      { apiName: this.apiName, ...config },
    );

  upload = (input: FormData, config?: Partial<Rest.Config>) =>
    this.restService.request<any, AssetDocumentDto>(
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/asset-document/upload',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );
}
