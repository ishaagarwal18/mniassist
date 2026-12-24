import { RestService } from '@abp/ng.core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { DocumentTemplateService } from './document-template.service';
import { PrintDocumentKind, PrintTemplate } from './models';

describe('DocumentTemplateService', () => {
  function setup() {
    const request = vi.fn(() => of(new Blob()));
    TestBed.configureTestingModule({
      providers: [{ provide: RestService, useValue: { request } }],
    });
    return { service: TestBed.inject(DocumentTemplateService), request };
  }

  // The server reads Get… as a GET and names anything else after the verb it does not know as a POST: Preview is a POST, like the
  // downloads. Asking with a GET came back 405.
  it('asks for a sample with a POST, kind and look in the query', () => {
    const { service, request } = setup();
    service.preview(PrintDocumentKind.Invoice, PrintTemplate.Modern).subscribe();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        url: '/api/auto-reach/document-template/preview',
        responseType: 'blob',
        params: { kind: PrintDocumentKind.Invoice, template: PrintTemplate.Modern },
      }),
      expect.anything(),
    );
  });

  it('reads the choice with a GET and saves it with a PUT', () => {
    const { service, request } = setup();
    service.get().subscribe();
    service.update({ quotation: 0, salesOrder: 1, invoice: 2 }).subscribe();
    expect(request).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ method: 'GET', url: '/api/auto-reach/document-template' }),
      expect.anything(),
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ method: 'PUT' }),
      expect.anything(),
    );
  });
});
