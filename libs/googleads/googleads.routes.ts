import { Routes } from '@angular/router';

/** Routes of the Google Ads lead capture module (googleads): the screens it owns inside the app shell. Map: docs/architecture/modules.md in autoreach-api. */
export const googleadsRoutes: Routes = [
  {
    path: 'google-ads',
    title: 'Google Ads leads · MNI Assist',
    loadComponent: () => import('./leads/google-ads').then((m) => m.ArGoogleAds),
  },
];
