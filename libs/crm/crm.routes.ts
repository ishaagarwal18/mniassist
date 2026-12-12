import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { formPage } from '@autoreach/layout/route-helpers';

/** Routes of the CRM & sales pipeline module (crm): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const crmRoutes: Routes = [
  {
    path: 'indiamart',
    title: 'IndiaMART leads · MNI Assist',
    loadComponent: () => import('./indiamart/indiamart').then((m) => m.ArIndiaMart),
  },
  {
    path: 'enquiries',
    title: 'Enquiries · MNI Assist',
    loadComponent: () => import('./pipeline/enquiries').then((m) => m.ArEnquiries),
  },
  {
    path: 'enquiries/new',
    title: 'New Enquiry · MNI Assist',
    loadComponent: () => import('./pipeline/enquiry-form').then((m) => m.ArEnquiryForm),
  },
  {
    path: 'enquiries/pipelines',
    title: 'Pipelines · MNI Assist',
    loadComponent: () => import('./pipeline/pipeline-stages').then((m) => m.ArPipelineStages),
  },
  {
    path: 'contacts/accounts/credit',
    title: 'Buyers & credit · MNI Assist',
    loadComponent: () => import('./reorder/account-credit').then((m) => m.ArAccountCredit),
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
  {
    path: 'forecast',
    title: 'Forecast · MNI Assist',
    loadComponent: () => import('./pipeline/forecast').then((m) => m.ArForecast),
  },
  {
    path: 'quotations',
    title: 'Quotations · MNI Assist',
    loadComponent: () => import('./pipeline/quotations').then((m) => m.ArQuotations),
  },
  {
    path: 'quotations/new',
    title: 'New quotation · MNI Assist',
    loadComponent: () => import('./pipeline/quotation-form').then((m) => m.ArQuotationForm),
  },
  {
    path: 'quotations/:id/edit',
    title: 'Quotation · MNI Assist',
    loadComponent: () => import('./pipeline/quotation-form').then((m) => m.ArQuotationForm),
  },
  {
    path: 'quotations/import',
    title: 'Quote from a file · MNI Assist',
    loadComponent: () =>
      import('./pipeline/boq-import/new-boq-import-page').then((m) => m.ArNewBoqImportPage),
  },
  {
    path: 'quotations/import/:id',
    title: 'Review import · MNI Assist',
    loadComponent: () =>
      import('./pipeline/boq-import/boq-import-review-page').then((m) => m.ArBoqImportReviewPage),
  },
  {
    path: 'quotations/imports',
    title: 'File imports · MNI Assist',
    loadComponent: () => import('./pipeline/boq-import/boq-imports').then((m) => m.ArBoqImports),
  },
  {
    path: 'quotations/cross-references',
    title: 'Cross-references · MNI Assist',
    loadComponent: () =>
      import('./pipeline/boq-import/cross-references').then((m) => m.ArCrossReferences),
  },
  {
    path: 'pipeline/ai-negotiator',
    title: 'Autonomous AI Negotiator · MNI Assist',
    loadComponent: () =>
      import('./pipeline/ai-negotiator/ai-negotiator').then((m) => m.ArAiNegotiator),
  },
  {
    path: 'renewals',
    title: 'AMC renewals · MNI Assist',
    loadComponent: () => import('./pipeline/renewals').then((m) => m.ArRenewals),
  },
  {
    path: 'spares',
    title: 'Spares due · MNI Assist',
    loadComponent: () => import('./pipeline/spares').then((m) => m.ArSpares),
  },
  {
    path: 'spares/rules',
    title: 'Spares automation rules · MNI Assist',
    loadComponent: () => import('./pipeline/spares-rules-page').then((m) => m.ArSparesRulesPage),
  },
  {
    path: 'reorders',
    title: 'Re-orders · MNI Assist',
    loadComponent: () => import('./reorder/reorders').then((m) => m.ArReorders),
  },
  {
    path: 'reorders/send',
    title: 'Send a re-order link · MNI Assist',
    loadComponent: () => import('./reorder/reorder-send-page').then((m) => m.ArReorderSendPage),
  },
  {
    path: 'reorders/settings',
    title: 'Re-order portal settings · MNI Assist',
    loadComponent: () =>
      import('./reorder/reorder-settings-page').then((m) => m.ArReorderSettingsPage),
  },
  {
    path: 'reorders/dispatch/:quotationId',
    title: 'Dispatch an order · MNI Assist',
    loadComponent: () =>
      import('./reorder/reorder-dispatch-page').then((m) => m.ArReorderDispatchPage),
  },
  {
    path: 'network',
    title: 'Dealer network · MNI Assist',
    loadComponent: () => import('./network/network').then((m) => m.ArNetwork),
  },
  formPage('network/invite', 'Invite a dealer', 'invite', () =>
    import('./network/network').then((m) => m.ArNetwork),
  ),
  formPage('network/dealers/:id/edit', 'Dealer territory', 'territory', () =>
    import('./network/network').then((m) => m.ArNetwork),
  ),
  formPage('network/settings', 'Network settings', 'settings', () =>
    import('./network/network').then((m) => m.ArNetwork),
  ),
  formPage('network/leads/:id', 'Lead details', 'lead', () =>
    import('./network/network').then((m) => m.ArNetwork),
  ),
  formPage('network/offers/:id/conversation', 'Customer conversation', 'conversation', () =>
    import('./network/network').then((m) => m.ArNetwork),
  ),
  {
    path: 'network/incoming',
    title: 'Leads for us · MNI Assist',
    data: { tab: 'incoming' },
    loadComponent: () => import('./network/network').then((m) => m.ArNetwork),
  },
  {
    path: 'installed-base',
    title: 'Installed base · MNI Assist',
    loadComponent: () => import('./pipeline/installed-base').then((m) => m.ArInstalledBase),
  },
  {
    path: 'installed-base/new',
    title: 'Register a machine · MNI Assist',
    loadComponent: () => import('./pipeline/register-machine').then((m) => m.ArRegisterMachine),
  },
  {
    path: 'obsolescence',
    title: 'Obsolescence radar · MNI Assist',
    loadComponent: () => import('./pipeline/obsolescence/radar-page').then((m) => m.ArRadarPage),
  },
  {
    path: 'obsolescence/settings',
    title: 'Radar settings · MNI Assist',
    loadComponent: () =>
      import('./pipeline/obsolescence/settings-page').then((m) => m.ArObsolescenceSettingsPage),
  },
  {
    path: 'documents/lifecycle',
    title: 'Lifecycle rules · MNI Assist',
    loadComponent: () =>
      import('./pipeline/obsolescence/lifecycle-page').then((m) => m.ArLifecyclePage),
  },
  {
    path: 'installed-base/sites',
    title: 'Plant sites · MNI Assist',
    loadComponent: () => import('./pipeline/sites/sites-page').then((m) => m.ArSitesPage),
  },
  {
    path: 'installed-base/sites/:id',
    title: 'Site · MNI Assist',
    loadComponent: () => import('./pipeline/sites/site-page').then((m) => m.ArSitePage),
  },
  {
    path: 'installed-base/:id',
    title: 'Machine · MNI Assist',
    loadComponent: () => import('./pipeline/machine/machine-page').then((m) => m.ArMachinePage),
  },
  {
    path: 'tasks',
    title: 'Tasks · MNI Assist',
    loadComponent: () => import('./activities/tasks').then((m) => m.ArTasks),
  },
  {
    path: 'forms',
    title: 'Web forms · MNI Assist',
    loadComponent: () => import('./forms/forms').then((m) => m.ArWebForms),
  },
  {
    path: 'meetings',
    title: 'Meetings · MNI Assist',
    loadComponent: () => import('./activities/meetings').then((m) => m.ArMeetings),
  },
  formPage('meetings/new', 'Schedule meeting', 'new', () =>
    import('./activities/schedule-meeting-page').then((m) => m.ArScheduleMeetingPage),
  ),
  {
    path: 'reminders',
    title: 'Follow-up reminders · MNI Assist',
    loadComponent: () =>
      import('./pipeline/follow-up-reminders').then((m) => m.ArFollowUpReminders),
  },
  {
    path: 'enquiries/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/enquiries'], { queryParams: { open: params['id'] } }),
  },
];
