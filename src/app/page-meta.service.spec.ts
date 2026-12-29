import { TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAGE_DESCRIPTIONS, PageMetaService } from './page-meta.service';

describe('PageMetaService', () => {
  const canonical = () => document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const description = () => TestBed.inject(Meta).getTag('name="description"')?.content;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('gives a public page its own description and canonical address, without the query', () => {
    TestBed.inject(PageMetaService).apply('/industries/oems/?utm_source=x#top');
    expect(description()).toBe(PAGE_DESCRIPTIONS['/industries/oems']);
    expect(canonical()?.href).toBe(`${location.origin}/industries/oems`);
  });

  it('removes them on a page that is not public', () => {
    const service = TestBed.inject(PageMetaService);
    service.apply('/roi');
    service.apply('/contacts');
    expect(canonical()).toBeNull();
    expect(description()).not.toBe(PAGE_DESCRIPTIONS['/roi']);
  });
});
