import { Routes } from '@angular/router';
import { formPage } from '@autoreach/layout/route-helpers';

/** Routes of the Billing module (billing): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const billingRoutes: Routes = [
  {
    path: 'collections',
    title: 'Collections · MNI Assist',
    loadComponent: () => import('./payments/collections').then((m) => m.ArCollections),
  },
  {
    path: 'collections/settings',
    title: 'Collection reminders · MNI Assist',
    loadComponent: () =>
      import('./payments/collections-settings-page').then((m) => m.ArCollectionsSettingsPage),
  },
  // Notification buttons (WalletMonitorWorker, MeterAggregatorWorker, ReconciliationAppService,
  // BreachNotificationWorker) point at these addresses; stored notifications keep them, so they redirect.
  { path: 'billing/wallet', redirectTo: 'billing', pathMatch: 'full' },
  { path: 'billing/reconciliation/:id', redirectTo: 'billing/invoices', pathMatch: 'full' },
  {
    path: 'billing',
    title: 'Billing · MNI Assist',
    loadComponent: () => import('./billing/billing').then((m) => m.ArBilling),
  },
  {
    path: 'billing/costs',
    title: 'Costs · MNI Assist',
    loadComponent: () => import('./billing/costs').then((m) => m.ArCosts),
  },
  formPage('billing/top-up', 'Top up wallet · MNI Assist', 'topup', () =>
    import('./billing/billing').then((m) => m.ArBilling),
  ),
  {
    path: 'billing/invoices',
    title: 'Invoices · MNI Assist',
    loadComponent: () => import('./billing/invoices').then((m) => m.ArInvoices),
  },
  formPage('billing/invoices/generate', 'Generate invoice · MNI Assist', 'generate', () =>
    import('./billing/invoices').then((m) => m.ArInvoices),
  ),
  formPage('billing/invoices/reconcile', "Check Meta's invoice · MNI Assist", 'reconcile', () =>
    import('./billing/invoices').then((m) => m.ArInvoices),
  ),
  {
    // The workspace's own Razorpay account for customer payment links. Not platform/payment-gateways, which holds
    // the platform's billing keys: a redirect here once sent people there and payment links stayed "not set up".
    path: 'settings/payments',
    title: 'Payments · MNI Assist',
    loadComponent: () => import('./payments/payments-settings').then((m) => m.ArPaymentsSettings),
  },
];
