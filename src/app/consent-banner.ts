import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';

import {
  analyticsConfigured,
  analyticsConsent,
  isMeasuredPage,
  measurePage,
  setConsent,
  stopOutsideMarketing,
} from '@autoreach/core/util/analytics';

/** Asks a visitor to a marketing page before anything is measured, and reports the pages they accept for. */
@Component({
  selector: 'app-consent-banner',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (asking()) {
      <section class="cb" aria-label="Cookie choices">
        <p>
          May we use Google Analytics cookies to see which pages and ads bring visitors? Nothing is
          measured unless you accept. <a routerLink="/privacy">Privacy policy</a>
        </p>
        <div class="cb__actions">
          <button type="button" (click)="choose('denied')">Decline</button>
          <button type="button" (click)="choose('granted')">Accept</button>
        </div>
      </section>
    }
  `,
  styles: `
    /* Dressed like the dark marketing pages it appears on. */
    .cb {
      position: fixed;
      z-index: 1000;
      left: 12px;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom));
      max-width: 680px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
      padding: 20px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.14); /* style-tokens: allow */
      border-radius: var(--ar-radius-modal);
      background: linear-gradient(135deg, #0f1f3a 0%, #070d1c 100%); /* style-tokens: allow */
      color: #dbe4f5; /* style-tokens: allow */
      box-shadow: 0 24px 60px -20px rgba(0, 0, 0, 0.7); /* style-tokens: allow */
    }
    .cb::before {
      content: '';
      position: absolute;
      inset: 0 0 auto;
      height: 3px;
      background: linear-gradient(90deg, #1769ff, #0ea5a4); /* style-tokens: allow */
    }
    p {
      flex: 1 1 320px;
      margin: 0;
      font-size: var(--ar-fs-md);
      line-height: 1.6;
    }
    a {
      color: #7fb0ff; /* style-tokens: allow */
    }
    .cb__actions {
      display: flex;
      gap: 10px;
      margin-left: auto;
    }
    /* Both choices look alike: declining is as easy as accepting. */
    button {
      min-height: 44px;
      padding: 0 24px;
      border: 1px solid rgba(94, 234, 212, 0.55); /* style-tokens: allow */
      border-radius: var(--ar-radius-pill);
      background: rgba(255, 255, 255, 0.06); /* style-tokens: allow */
      color: #fff; /* style-tokens: allow */
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      cursor: pointer;
      transition:
        background 0.2s ease,
        border-color 0.2s ease;
    }
    button:hover {
      border-color: transparent;
      background: linear-gradient(135deg, #1769ff, #0ea5a4); /* style-tokens: allow */
    }
    a:focus-visible,
    button:focus-visible {
      outline: 2px solid #5eead4; /* style-tokens: allow */
      outline-offset: 2px;
    }
  `,
})
export class ArConsentBanner {
  private readonly router = inject(Router);
  /** The address shown, without its fragment; empty until the first navigation ends. The banner is
   *  loaded late, so it starts from the page already showing. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects.split('#')[0]),
    ),
    { initialValue: this.router.navigated ? this.router.url.split('#')[0] : '' },
  );

  protected readonly asking = computed(
    () =>
      analyticsConfigured() &&
      analyticsConsent() === null &&
      !!this.url() &&
      isMeasuredPage(this.url().split('?')[0]),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe((e) => stopOutsideMarketing(e.url));
    effect(() => {
      analyticsConsent();
      const url = this.url();
      if (url) measurePage(url);
    });
  }

  protected choose(value: 'granted' | 'denied'): void {
    setConsent(value);
  }
}
