import { Routes } from '@angular/router';

/** Routes of the digital twin module (digitaltwin): the site screens it owns inside the app shell. Map: docs/architecture/modules.md in autoreach-api. */
export const digitaltwinRoutes: Routes = [
  {
    path: 'installed-base/sites',
    title: 'Plant sites · MNI Assist',
    loadComponent: () => import('./sites/sites-page').then((m) => m.ArSitesPage),
  },
  {
    path: 'installed-base/sites/:id',
    title: 'Site · MNI Assist',
    loadComponent: () => import('./sites/site-page').then((m) => m.ArSitePage),
  },
];
