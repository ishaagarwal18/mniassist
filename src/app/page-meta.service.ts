import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** What search results say about each public page. One entry for every address in public/sitemap.xml. */
export const PAGE_DESCRIPTIONS: Record<string, string> = {
  '/': 'WhatsApp enquiries, quotations, service requests, AMC renewals and payment reminders in one workspace for machinery makers, OEMs and dealers.',
  '/industries':
    'MNI Assist for system integrators, machine OEMs, and distributors and dealers of industrial equipment.',
  '/industries/system-integrators':
    'For system integrators: quote faster, follow up every enquiry and never miss an AMC renewal.',
  '/industries/oems':
    'For machine OEMs: keep the customer for the machine’s whole life, from installation to AMC renewal.',
  '/industries/distributors':
    'For distributors and dealers: answer faster than the next supplier and get paid sooner.',
  '/editions':
    'MNI Assist editions: WhatsApp API, CRM, reseller, distributor and OEM manufacturer. Pick the one that matches what you do.',
  '/editions/whatsapp-api':
    'The WhatsApp Business API on its own: send messages from your own software.',
  '/editions/crm':
    'Every enquiry, quotation and follow-up in one place, with contacts and campaigns.',
  '/editions/distributor': 'Quote, supply and service the machines you sell.',
  '/editions/oem': 'Run your dealer network and follow every machine you ship.',
  '/editions/reseller': 'Sell MNI Assist under your own brand.',
  '/roi': 'Estimate what AI voice agents could save your team on routine calls each month.',
  '/api-onboarding': 'Set up the WhatsApp Business API for your own software with MNI Assist.',
  '/privacy': 'How MNI Assist collects, uses, shares and keeps personal data.',
  '/terms': 'The terms for using MNI Assist, a product of Emnisoft Private Limited.',
};

/** Gives each public page its own description and canonical address as the visitor moves around. */
@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly router = inject(Router);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  /** The description in index.html, put back on pages that have none of their own. */
  private readonly fallback = this.meta.getTag('name="description"')?.content ?? '';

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
    this.meta.updateTag({ name: 'description', content: description ?? this.fallback });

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
