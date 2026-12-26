import { Routes } from '@angular/router';

/** Routes of the IndiaMART lead capture module (indiamart): the screens it owns inside the app shell. Map: docs/architecture/modules.md in autoreach-api. */
export const indiamartRoutes: Routes = [
  {
    path: 'indiamart',
    title: 'IndiaMART leads · MNI Assist',
    loadComponent: () => import('./indiamart-leads/indiamart').then((m) => m.ArIndiaMart),
  },
];
