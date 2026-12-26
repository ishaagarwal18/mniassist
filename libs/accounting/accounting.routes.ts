import { Routes } from '@angular/router';

/** Routes of the Accounting module (accounting): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const accountingRoutes: Routes = [
  {
    path: 'billing/due',
    title: 'Milestones due · MNI Assist',
    loadComponent: () =>
      import('./project-billing/milestones-due-page').then((m) => m.ArMilestonesDuePage),
  },
  {
    path: 'billing/tests/:id',
    title: 'Acceptance test · MNI Assist',
    loadComponent: () =>
      import('./project-billing/acceptance-test-page').then((m) => m.ArAcceptanceTestPage),
  },
  {
    path: 'billing/reports',
    title: 'Billing reports · MNI Assist',
    loadComponent: () =>
      import('./project-billing/billing-reports-page').then((m) => m.ArBillingReportsPage),
  },
  {
    path: 'billing/retention',
    title: 'Retention · MNI Assist',
    loadComponent: () => import('./project-billing/retention-page').then((m) => m.ArRetentionPage),
  },
  {
    path: 'sales/backorders',
    title: 'Backorders · MNI Assist',
    loadComponent: () => import('./sales/orders/backorders').then((m) => m.ArBackorders),
  },
  {
    path: 'sales/orders',
    title: 'Sales orders · MNI Assist',
    loadComponent: () => import('./sales/orders/orders').then((m) => m.ArSalesOrders),
  },
  {
    path: 'sales/orders/new',
    title: 'New sales order · MNI Assist',
    loadComponent: () =>
      import('./sales/new-sales-record-pages').then((m) => m.ArNewSalesOrderPage),
  },
  {
    path: 'sales/orders/:id/edit',
    title: 'Edit sales order · MNI Assist',
    loadComponent: () =>
      import('./sales/new-sales-record-pages').then((m) => m.ArEditSalesOrderPage),
  },
  {
    path: 'sales/orders/:id',
    title: 'Sales order · MNI Assist',
    loadComponent: () => import('./sales/orders/sales-order-page').then((m) => m.ArSalesOrderPage),
  },
  {
    path: 'sales/challans',
    title: 'Delivery challans · MNI Assist',
    loadComponent: () =>
      import('./sales/challans/delivery-challans').then((m) => m.ArDeliveryChallans),
  },
  {
    path: 'sales/challans/new',
    title: 'New delivery challan · MNI Assist',
    loadComponent: () =>
      import('./sales/new-sales-record-pages').then((m) => m.ArNewDeliveryChallanPage),
  },
  {
    path: 'sales/challans/:id/edit',
    title: 'Edit delivery challan · MNI Assist',
    loadComponent: () =>
      import('./sales/new-sales-record-pages').then((m) => m.ArEditDeliveryChallanPage),
  },
  {
    path: 'sales/challans/:id',
    title: 'Delivery challan · MNI Assist',
    loadComponent: () =>
      import('./sales/challans/delivery-challan-page').then((m) => m.ArDeliveryChallanPage),
  },
  {
    path: 'sales/invoices',
    title: 'Sales invoices · MNI Assist',
    loadComponent: () => import('./sales/invoices/sales-invoices').then((m) => m.ArSalesInvoices),
  },
  {
    path: 'sales/invoices/new',
    title: 'New invoice · MNI Assist',
    loadComponent: () =>
      import('./sales/new-sales-record-pages').then((m) => m.ArNewSalesInvoicePage),
  },
  {
    path: 'sales/invoices/:id',
    title: 'Sales invoice · MNI Assist',
    loadComponent: () =>
      import('./sales/invoices/sales-invoice-page').then((m) => m.ArSalesInvoicePage),
  },
  {
    path: 'finance/document-posting',
    title: 'Document posting · MNI Assist',
    loadComponent: () => import('./finance/document-posting').then((m) => m.ArDocumentPosting),
  },
  {
    path: 'finance/chart-of-accounts',
    title: 'Chart of accounts · MNI Assist',
    loadComponent: () =>
      import('./finance/chart-of-accounts/chart-of-accounts').then(
        (m) => m.ChartOfAccountsComponent,
      ),
  },
  {
    path: 'finance/chart-of-accounts/new',
    title: 'Add Account · MNI Assist',
    loadComponent: () =>
      import('./finance/chart-of-accounts/new-account-page').then((m) => m.ArNewAccountPage),
  },
  {
    path: 'finance/journal-entries',
    title: 'Journal vouchers · MNI Assist',
    loadComponent: () =>
      import('./finance/journal-entries/journal-entries').then((m) => m.JournalEntriesComponent),
  },
  {
    path: 'finance/journal-entries/new',
    title: 'New Journal Voucher · MNI Assist',
    loadComponent: () =>
      import('./finance/journal-entries/new-journal-voucher-page').then(
        (m) => m.ArNewJournalVoucherPage,
      ),
  },
  {
    path: 'finance/journal-entries/:id/edit',
    title: 'Edit Journal Voucher · MNI Assist',
    loadComponent: () =>
      import('./finance/journal-entries/new-journal-voucher-page').then(
        (m) => m.ArNewJournalVoucherPage,
      ),
  },
  {
    path: 'finance/statements',
    title: 'Financial statements · MNI Assist',
    loadComponent: () =>
      import('./finance/statements/financial-statements').then(
        (m) => m.FinancialStatementsComponent,
      ),
  },
  {
    path: 'finance/gst-compliance',
    title: 'GST compliance · MNI Assist',
    loadComponent: () =>
      import('./finance/gst-compliance/gst-compliance').then((m) => m.GstComplianceComponent),
  },
  {
    path: 'finance/gst-compliance/connection',
    title: 'GST portal connection · MNI Assist',
    loadComponent: () =>
      import('./finance/gst-compliance/gst-portal-connection').then((m) => m.ArGstPortalConnection),
  },
  {
    path: 'finance/gst-compliance/eway/:id',
    title: 'Generate E-Way Bill · MNI Assist',
    loadComponent: () =>
      import('./finance/gst-compliance/generate-eway-page').then((m) => m.ArGenerateEWayPage),
  },
  {
    path: 'oem/registrations',
    title: 'Deal registrations · MNI Assist',
    loadComponent: () => import('./oem/registrations-page').then((m) => m.ArRegistrationsPage),
  },
  {
    path: 'oem/registrations/new',
    title: 'New deal registration · MNI Assist',
    loadComponent: () => import('./oem/registration-page').then((m) => m.ArRegistrationPage),
  },
  {
    path: 'oem/registrations/:id',
    title: 'Deal registration · MNI Assist',
    loadComponent: () => import('./oem/registration-page').then((m) => m.ArRegistrationPage),
  },
  {
    path: 'oem/spa',
    title: 'Special prices · MNI Assist',
    loadComponent: () => import('./oem/spas-page').then((m) => m.ArSpasPage),
  },
  {
    path: 'oem/spa/new',
    title: 'New special price · MNI Assist',
    loadComponent: () => import('./oem/spa-page').then((m) => m.ArSpaPage),
  },
  {
    path: 'oem/spa/:id',
    title: 'Special price · MNI Assist',
    loadComponent: () => import('./oem/spa-page').then((m) => m.ArSpaPage),
  },
  {
    path: 'oem/claims',
    title: 'OEM claims · MNI Assist',
    loadComponent: () => import('./oem/claims-page').then((m) => m.ArClaimsPage),
  },
  {
    path: 'oem/claims/:id',
    title: 'OEM claim · MNI Assist',
    loadComponent: () => import('./oem/claim-page').then((m) => m.ArClaimPage),
  },
  {
    path: 'oem/reports',
    title: 'OEM pricing reports · MNI Assist',
    loadComponent: () => import('./oem/oem-reports-page').then((m) => m.ArOemReportsPage),
  },
  {
    path: 'oem/settings',
    title: 'OEM settings · MNI Assist',
    loadComponent: () => import('./oem/oem-settings-page').then((m) => m.ArOemSettingsPage),
  },
];
