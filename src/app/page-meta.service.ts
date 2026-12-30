import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import pages from './page-meta.json';

/** What search results and link previews say about each public page: one entry for every address in
 *  public/sitemap.xml. scripts/write-page-previews.mjs writes the same text into the built site. */
export const PAGE_DESCRIPTIONS: Record<string, string> = Object.fromEntries(
  Object.entries(pages).map(([path, page]) => [path, page.description]),
);

/** Gives each public page its own description and canonical address as the visitor moves around. */
@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => this.apply(e.urlAfterRedirects));
    // This service is loaded late, so the first page may already be showing.
    if (this.router.navigated) this.apply(this.router.url);
  }

  apply(url: string): void {
    const path = url.split(/[?#]/)[0].replace(/(.)\/+$/, '$1');
    const description = PAGE_DESCRIPTIONS[path];
    this.meta.updateTag({ name: 'description', content: description ?? PAGE_DESCRIPTIONS['/'] });

    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!description) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = this.document.location.origin + path;
  }
}
