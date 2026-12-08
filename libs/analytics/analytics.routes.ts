import { Routes } from '@angular/router';
import { formPage } from '@autoreach/layout/route-helpers';

/** Routes of the Analytics & reports module (analytics): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const analyticsRoutes: Routes = [
  {
    path: 'home',
    data: { preload: true },
    title: 'Home · MNI Assist',
    loadComponent: () => import('./dashboard/dashboard').then((m) => m.ArDashboard),
  },
  {
    path: 'analytics',
    title: 'Analytics · MNI Assist',
    loadComponent: () => import('./analytics/analytics').then((m) => m.ArAnalytics),
  },
  formPage('analytics/drilldown', 'Conversion drill-down', 'drilldown', () =>
    import('./analytics/analytics').then((m) => m.ArAnalytics),
  ),
  {
    path: 'analytics/campaigns',
    title: 'Campaign results · MNI Assist',
    loadComponent: () => import('./analytics/campaign-results').then((m) => m.ArCampaignResults),
  },
  {
    path: 'analytics/ads',
    title: 'Ad attribution · MNI Assist',
    loadComponent: () => import('./analytics/ad-attribution').then((m) => m.ArAdAttribution),
  },
  {
    // Facebook sends the person back here after "Connect an ad account".
    path: 'analytics/ads/callback',
    title: 'Ad attribution · MNI Assist',
    loadComponent: () => import('./analytics/ad-attribution').then((m) => m.ArAdAttribution),
  },
  {
    path: 'analytics/dashboards',
    title: 'Custom dashboards · MNI Assist',
    loadComponent: () => import('./analytics/dashboards').then((m) => m.ArCustomDashboards),
  },
  formPage('analytics/dashboards/new', 'New dashboard', 'new', () =>
    import('./analytics/dashboards').then((m) => m.ArCustomDashboards),
  ),
  formPage('analytics/dashboards/:id/edit', 'Edit dashboard', 'edit', () =>
    import('./analytics/dashboards').then((m) => m.ArCustomDashboards),
  ),
  {
    path: 'reports',
    title: 'Reports · MNI Assist',
    loadComponent: () => import('./reports/reports-hub').then((m) => m.ArReportsHub),
  },
  {
    path: 'reports/exports',
    title: 'My exports · MNI Assist',
    loadComponent: () => import('./reports/my-exports').then((m) => m.ArMyExports),
  },
  {
    path: 'reports/business',
    title: 'Business reports · MNI Assist',
    loadComponent: () => import('./reports/business-reports').then((m) => m.ArBusinessReports),
  },
  { path: 'analytics/quality', redirectTo: 'channels/numbers', pathMatch: 'full' },
];
