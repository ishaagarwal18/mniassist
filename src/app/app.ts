import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ThemeService } from '@autoreach/core/services/theme.service';
import { PwaService } from '@autoreach/core/services/pwa.service';
import { FeatureFlagStore } from '@autoreach/core/services/feature-flag.store';
import { ArConsentBanner } from './consent-banner';
import { PageMetaService } from './page-meta.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ArConsentBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<router-outlet /><app-consent-banner />`,
})
export class App {
  // Started here so the theme follows every navigation, inside the shell or not.
  private readonly theme = inject(ThemeService);
  // Initialized at root to manage Service Worker, network state, and installation prompts.
  private readonly pwa = inject(PwaService);
  // Loads the platform's feature flags after sign-in, for menus and screens that depend on them.
  private readonly flags = inject(FeatureFlagStore);
  // Sets the description and canonical address of the public pages.
  private readonly pageMeta = inject(PageMetaService);
}
