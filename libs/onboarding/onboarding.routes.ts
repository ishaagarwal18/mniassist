import { Routes } from '@angular/router';
import { setupIncompleteGuard } from './onboarding/setup-incomplete.guard';

/** Routes of the Onboarding & customer portals module (onboarding): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const onboardingRoutes: Routes = [
  {
    path: 'getting-started',
    title: 'Get started · MNI Assist',
    // Gone once every step is done: the menu hides it and the address opens Home.
    canActivate: [setupIncompleteGuard],
    loadComponent: () => import('./onboarding/wizard').then((m) => m.ArOnboardingWizard),
  },
];
