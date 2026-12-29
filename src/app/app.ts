import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  ViewContainerRef,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ThemeService } from '@autoreach/core/services/theme.service';
import { PwaService } from '@autoreach/core/services/pwa.service';
import { FeatureFlagStore } from '@autoreach/core/services/feature-flag.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet />`,
})
export class App {
  // Started here so the theme follows every navigation, inside the shell or not.
  private readonly theme = inject(ThemeService);
  // Initialized at root to manage Service Worker, network state, and installation prompts.
  private readonly pwa = inject(PwaService);
  // Loads the platform's feature flags after sign-in, for menus and screens that depend on them.
  private readonly flags = inject(FeatureFlagStore);

  constructor() {
    // The consent banner, and the public pages' descriptions and canonical addresses, are loaded on
    // their own to keep them out of the initial bundle.
    const injector = inject(Injector);
    const view = inject(ViewContainerRef);
    void import('./page-meta.service').then((m) => injector.get(m.PageMetaService));
    void import('./consent-banner').then((m) => view.createComponent(m.ArConsentBanner));
  }
}
