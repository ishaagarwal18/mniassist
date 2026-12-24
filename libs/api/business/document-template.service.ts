import { RestService, Rest } from '@abp/ng.core';
import { Injectable, inject } from '@angular/core';
import type {
  DocumentTemplatesDto,
  PrintDocumentKind,
  PrintTemplate,
  UpdateDocumentTemplatesInput,
} from './models';

@Injectable({
  providedIn: 'root',
})
export class DocumentTemplateService {
  private restService = inject(RestService);
  apiName = 'AutoReach';

  get = (config?: Partial<Rest.Config>) =>
    this.restService.request<any, DocumentTemplatesDto>(
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/document-template',
      },
      { apiName: this.apiName, ...config },
    );

  update = (input: UpdateDocumentTemplatesInput, config?: Partial<Rest.Config>) =>
    this.restService.request<any, DocumentTemplatesDto>(
      {
        method: 'PUT',
        headers: { Accept: 'application/json' },
        url: '/api/auto-reach/document-template',
        body: input,
      },
      { apiName: this.apiName, ...config },
    );

  /** A sample document of this kind in this look, as a PDF. A POST, like the downloads: the server names this action Preview, which is not one of the verbs it reads as a GET. */
  preview = (kind: PrintDocumentKind, template: PrintTemplate, config?: Partial<Rest.Config>) =>
    this.restService.request<any, Blob>(
      {
        method: 'POST',
        responseType: 'blob',
        headers: { Accept: 'application/octet-stream' },
        url: '/api/auto-reach/document-template/preview',
        params: { kind, template },
      },
      { apiName: this.apiName, ...config },
    );
}
