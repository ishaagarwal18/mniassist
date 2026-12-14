import { Routes } from '@angular/router';

/** Routes of the LinkedIn lead capture module (linkedin): the screens it owns inside the app shell. Map: docs/architecture/modules.md in autoreach-api. */
export const linkedinRoutes: Routes = [
  {
    path: 'linkedin',
    title: 'LinkedIn leads · MNI Assist',
    loadComponent: () => import('./linkedin-leads/linkedin').then((m) => m.ArLinkedIn),
  },
];
