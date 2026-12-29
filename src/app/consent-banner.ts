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
    .cb {
      position: fixed;
      z-index: 1000;
      left: 12px;
      right: 12px;
      bottom: calc(12px + env(safe-area-inset-bottom));
      max-width: 640px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding: 16px;
      border: 1px solid var(--ar-line-strong);
      border-radius: var(--ar-radius-modal);
      background: var(--ar-surface);
      color: var(--ar-text-primary);
      box-shadow: 0 16px 40px -16px rgba(15, 23, 42, 0.45);
    }
    p {
      flex: 1 1 320px;
      margin: 0;
      font-size: var(--ar-fs-md);
      line-height: 1.5;
    }
    a {
      color: var(--ar-primary);
    }
    .cb__actions {
      display: flex;
      gap: 8px;
      margin-left: auto;
    }
    /* Both choices look alike: declining is as easy as accepting. */
    button {
      min-height: 44px;
      padding: 0 20px;
      border: 1px solid var(--ar-text-primary);
      border-radius: var(--ar-radius-card);
      background: var(--ar-surface);
      color: var(--ar-text-primary);
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      cursor: pointer;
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
