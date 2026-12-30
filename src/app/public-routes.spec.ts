import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';

import { PUBLIC_PAGE_PREFIXES, onboardingPages } from '@autoreach/onboarding/routes';
import pageMeta from './page-meta.json';
import { routes } from './app.routes';

@Component({ template: 'Page' })
class PageStub {}

const stubbed = (list: Routes): Routes =>
  list.map((r) => ({ ...r, loadComponent: undefined, component: PageStub }));

describe('public page routes', () => {
  it('lists the first word of every lazy public page, and no other', async () => {
    const lazy = await onboardingPages.publicRoutes();
    const words = new Set(lazy.map((r) => r.path!.split('/')[0]));

    expect([...words].sort()).toEqual([...PUBLIC_PAGE_PREFIXES].sort());
  });

  it('opens every public page that has a title and description', async () => {
    const lazy = stubbed(await onboardingPages.publicRoutes());
    const addresses = Object.keys(pageMeta).filter((url) =>
      PUBLIC_PAGE_PREFIXES.includes(url.split('/')[1]),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          routes
            .filter((r) => r.matcher)
            .map((r) => ({ matcher: r.matcher, loadChildren: () => lazy })),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create();

    expect(addresses.length).toBeGreaterThan(10);
    for (const url of addresses) {
      await harness.navigateByUrl(url, PageStub);
      expect(TestBed.inject(Router).url).toBe(url);
    }
  });
});
