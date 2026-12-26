import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { formPage } from '@autoreach/layout/route-helpers';

/** Routes of the Platform module (platform): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const platformRoutes: Routes = [
  {
    path: 'whats-new',
    data: { authenticatedOnly: true },
    title: "What's new · MNI Assist",
    loadComponent: () => import('./help/whats-new').then((m) => m.ArWhatsNew),
  },
  {
    path: 'documents',
    title: 'Documents · MNI Assist',
    loadComponent: () => import('./documents/documents').then((m) => m.ArDocuments),
  },
  formPage('documents/new', 'Upload a document', 'new', () =>
    import('./documents/documents').then((m) => m.ArDocuments),
  ),
  {
    path: 'documents/products',
    title: 'Products · MNI Assist',
    loadComponent: () => import('./documents/products').then((m) => m.ArProducts),
  },
  formPage('documents/products/new', 'New product', 'new', () =>
    import('./documents/products').then((m) => m.ArProducts),
  ),
  formPage('documents/products/units', 'Units of measure', 'units', () =>
    import('./documents/products').then((m) => m.ArProducts),
  ),
  formPage('documents/products/import', 'Import products', 'import', () =>
    import('./documents/products').then((m) => m.ArProducts),
  ),
  formPage('documents/products/:id/edit', 'Edit product', 'edit', () =>
    import('./documents/products').then((m) => m.ArProducts),
  ),
  {
    path: 'documents/price-lists',
    title: 'Price lists · MNI Assist',
    loadComponent: () => import('./documents/price-lists').then((m) => m.ArPriceLists),
  },
  formPage('documents/price-lists/new', 'New price list', 'new', () =>
    import('./documents/price-lists').then((m) => m.ArPriceLists),
  ),
  formPage('documents/price-lists/:id/edit', 'Edit price list', 'edit', () =>
    import('./documents/price-lists').then((m) => m.ArPriceLists),
  ),
  formPage('documents/:id/edit', 'Edit document', 'edit', () =>
    import('./documents/documents').then((m) => m.ArDocuments),
  ),
  { path: 'settings/channels', redirectTo: 'channels', pathMatch: 'full' },
  {
    path: 'resellers',
    title: 'Reseller programme · MNI Assist',
    loadComponent: () => import('./resellers/resellers').then((m) => m.ArResellers),
  },
  formPage('resellers/register', 'Register partner', 'register', () =>
    import('./resellers/resellers').then((m) => m.ArResellers),
  ),
  formPage('resellers/:id/edit', 'Edit partner', 'edit', () =>
    import('./resellers/resellers').then((m) => m.ArResellers),
  ),
  formPage('resellers/:id/tier', 'Partner tier', 'tier', () =>
    import('./resellers/resellers').then((m) => m.ArResellers),
  ),
  formPage('resellers/:id/branding', 'Partner branding', 'branding', () =>
    import('./resellers/resellers').then((m) => m.ArResellers),
  ),
  formPage('resellers/:id/clients/new', 'Add client workspace', 'add-client', () =>
    import('./resellers/resellers').then((m) => m.ArResellers),
  ),
  {
    path: 'notifications',
    title: 'Notifications · MNI Assist',
    loadComponent: () => import('./notifications/notifications').then((m) => m.ArNotifications),
  },
  {
    path: 'settings',
    title: 'Settings · MNI Assist',
    loadComponent: () => import('./settings/settings').then((m) => m.ArSettings),
  },
  {
    path: 'settings/profile',
    title: 'Your profile · MNI Assist',
    loadComponent: () => import('./account/profile').then((m) => m.ArProfile),
  },
  {
    path: 'settings/members',
    title: 'Members & invites · MNI Assist',
    loadComponent: () => import('./settings/members').then((m) => m.ArMembers),
  },
  {
    path: 'settings/labels',
    title: 'Conversation labels · MNI Assist',
    loadComponent: () =>
      import('./settings/conversation-labels').then((m) => m.ArConversationLabels),
  },
  {
    path: 'settings/pick-lists',
    title: 'Masters · MNI Assist',
    loadComponent: () => import('./settings/pick-lists').then((m) => m.ArPickLists),
  },
  {
    path: 'settings/teams',
    title: 'Teams · MNI Assist',
    loadComponent: () => import('./settings/teams').then((m) => m.ArTeams),
  },
  formPage('settings/teams/new', 'New team', 'new', () =>
    import('./settings/teams').then((m) => m.ArTeams),
  ),
  formPage('settings/teams/:id/edit', 'Edit team', 'edit', () =>
    import('./settings/teams').then((m) => m.ArTeams),
  ),
  {
    path: 'settings/business-profile',
    title: 'Business profile · MNI Assist',
    loadComponent: () => import('./settings/business-profile').then((m) => m.ArBusinessProfile),
  },
  {
    path: 'settings/document-templates',
    title: 'Document templates · MNI Assist',
    loadComponent: () => import('./settings/document-templates').then((m) => m.ArDocumentTemplates),
  },
  {
    path: 'settings/billing-documents',
    title: 'Bank details and terms · MNI Assist',
    loadComponent: () => import('./settings/billing-documents').then((m) => m.ArBillingDocuments),
  },
  {
    path: 'settings/currencies',
    title: 'Currencies · MNI Assist',
    loadComponent: () => import('./settings/currencies').then((m) => m.ArCurrencies),
  },
  {
    path: 'settings/branding',
    title: 'Branding · MNI Assist',
    loadComponent: () => import('./settings/branding').then((m) => m.ArBranding),
  },
  {
    path: 'admin/tenants',
    title: 'Workspaces · MNI Assist',
    loadComponent: () => import('./admin/tenants').then((m) => m.ArAdminTenants),
  },
  formPage('admin/tenants/new', 'New workspace · MNI Assist', 'new', () =>
    import('./admin/tenants').then((m) => m.ArAdminTenants),
  ),
  formPage('admin/tenants/:id/rename', 'Rename workspace · MNI Assist', 'rename', () =>
    import('./admin/tenants').then((m) => m.ArAdminTenants),
  ),
  formPage('admin/tenants/:id/features', 'Workspace features · MNI Assist', 'features', () =>
    import('./admin/tenants').then((m) => m.ArAdminTenants),
  ),
  formPage('admin/tenants/:id/manage', 'Manage workspace · MNI Assist', 'manage', () =>
    import('./admin/tenants').then((m) => m.ArAdminTenants),
  ),
  {
    path: 'admin/users',
    title: 'Users · MNI Assist',
    loadComponent: () => import('./admin/users').then((m) => m.ArAdminUsers),
  },
  {
    path: 'admin/roles',
    title: 'Roles & permissions · MNI Assist',
    loadComponent: () => import('./admin/roles').then((m) => m.ArAdminRoles),
  },
  {
    path: 'settings/security-policy',
    title: 'Sign-in and password rules · MNI Assist',
    loadComponent: () => import('./settings/security-policy').then((m) => m.ArSecurityPolicy),
  },
  {
    path: 'templates/email',
    title: 'Email templates · MNI Assist',
    loadComponent: () => import('./settings/email-templates').then((m) => m.ArEmailTemplates),
  },
  formPage('templates/email/new', 'New email template · MNI Assist', 'new', () =>
    import('./settings/email-templates').then((m) => m.ArEmailTemplates),
  ),
  // The email templates moved in with the other templates; the old addresses keep working.
  { path: 'settings/email-templates', redirectTo: 'templates/email', pathMatch: 'full' },
  { path: 'settings/email-templates/new', redirectTo: 'templates/email/new', pathMatch: 'full' },
  {
    path: 'admin/audit-logs',
    title: 'Audit log · MNI Assist',
    loadComponent: () => import('./admin/audit-logs').then((m) => m.ArAdminAuditLogs),
  },
  {
    path: 'settings/reports',
    title: 'Scheduled reports · MNI Assist',
    loadComponent: () => import('./settings/reports').then((m) => m.ArScheduledReports),
  },
  formPage('settings/reports/new', 'New scheduled report', 'new', () =>
    import('./settings/reports').then((m) => m.ArScheduledReports),
  ),
  formPage('settings/reports/:id/edit', 'Edit scheduled report', 'edit', () =>
    import('./settings/reports').then((m) => m.ArScheduledReports),
  ),
  formPage('settings/reports/:id/preview', 'Preview scheduled report', 'preview', () =>
    import('./settings/reports').then((m) => m.ArScheduledReports),
  ),
  {
    path: 'settings/integrations',
    title: 'Integrations · MNI Assist',
    loadComponent: () => import('./settings/integrations').then((m) => m.ArIntegrations),
  },
  formPage(
    'settings/integrations/endpoints/new',
    'Add webhook endpoint · MNI Assist',
    'endpoint-new',
    () => import('./settings/integrations').then((m) => m.ArIntegrations),
  ),
  formPage('settings/integrations/crm/:id/mapping', 'Field mapping · MNI Assist', 'mapping', () =>
    import('./settings/integrations').then((m) => m.ArIntegrations),
  ),
  {
    path: 'settings/ai-assistant',
    title: 'AI assistant · MNI Assist',
    loadComponent: () => import('./settings/ai-assistant').then((m) => m.ArAiAssistant),
  },
  formPage('settings/ai-assistant/articles/new', 'Add knowledge article · MNI Assist', 'new', () =>
    import('./settings/ai-assistant').then((m) => m.ArAiAssistant),
  ),
  formPage(
    'settings/ai-assistant/articles/:id/edit',
    'Edit knowledge article · MNI Assist',
    'edit',
    () => import('./settings/ai-assistant').then((m) => m.ArAiAssistant),
  ),
  {
    path: 'settings/tasks-meetings',
    title: 'Tasks & meetings · MNI Assist',
    loadComponent: () =>
      import('./settings/activity-messaging-settings').then((m) => m.ArActivityMessagingSettings),
  },
  {
    path: 'settings/shipping',
    title: 'Shipping · MNI Assist',
    loadComponent: () => import('./settings/shipping-settings').then((m) => m.ArShippingSettings),
  },
  {
    path: 'settings/email',
    pathMatch: 'full',
    redirectTo: ({ queryParams }) =>
      inject(Router).createUrlTree(['/settings/email-sending'], { queryParams }),
  },
  {
    path: 'settings/email-sending',
    title: 'Email sending · MNI Assist',
    loadComponent: () => import('./settings/email-sending').then((m) => m.ArEmailSending),
  },
  {
    path: 'settings/support-access',
    title: 'Support access · MNI Assist',
    loadComponent: () => import('./settings/support-access').then((m) => m.ArSupportAccess),
  },
  formPage('settings/support-access/grant', 'Grant support access', 'grant', () =>
    import('./settings/support-access').then((m) => m.ArSupportAccess),
  ),
  {
    path: 'settings/agency',
    title: 'Agency mode · MNI Assist',
    loadComponent: () => import('./settings/agency').then((m) => m.ArAgency),
  },
  {
    path: 'platform',
    title: 'Platform · MNI Assist',
    loadComponent: () => import('./platform/console').then((m) => m.ArPlatformConsole),
  },
  formPage('platform/rates/new', 'Schedule rate card · MNI Assist', 'rates-new', () =>
    import('./platform/console').then((m) => m.ArPlatformConsole),
  ),
  {
    path: 'platform/support',
    title: 'Support sign-in · MNI Assist',
    loadComponent: () => import('./platform/support-sign-in').then((m) => m.ArSupportSignIn),
  },
  {
    path: 'platform/plans',
    title: 'Plans · MNI Assist',
    loadComponent: () => import('./platform/plans-page').then((m) => m.ArPlansPage),
  },
  {
    path: 'platform/newsletter',
    title: 'Newsletter · MNI Assist',
    loadComponent: () => import('./platform/newsletter-page').then((m) => m.ArNewsletterPage),
  },
  {
    path: 'platform/feature-flags',
    title: 'Feature flags · MNI Assist',
    loadComponent: () => import('./platform/feature-flags').then((m) => m.ArFeatureFlags),
  },
  formPage('platform/feature-flags/new', 'New feature flag rule', 'new', () =>
    import('./platform/feature-flags').then((m) => m.ArFeatureFlags),
  ),
  formPage('platform/feature-flags/:id/edit', 'Edit feature flag rule', 'edit', () =>
    import('./platform/feature-flags').then((m) => m.ArFeatureFlags),
  ),
  {
    path: 'platform/payment-gateways',
    title: 'Payment gateways · MNI Assist',
    loadComponent: () => import('./platform/payment-gateways').then((m) => m.ArPaymentGateways),
  },
  {
    path: 'platform/phone-numbers',
    title: 'Phone numbers · MNI Assist',
    loadComponent: () => import('./platform/phone-numbers').then((m) => m.ArPhoneNumbers),
  },
  {
    path: 'platform/api-customers',
    title: 'API customers · MNI Assist',
    loadComponent: () => import('./platform/api-customers').then((m) => m.ArApiCustomers),
  },
  {
    path: 'platform/ai-providers',
    title: 'AI providers · MNI Assist',
    loadComponent: () => import('./platform/ai-providers').then((m) => m.ArAiProviders),
  },
  {
    path: 'platform/status',
    title: 'Status page · MNI Assist',
    loadComponent: () => import('./platform/status-incidents').then((m) => m.ArStatusIncidents),
  },
  formPage('platform/status/new', 'Open incident · MNI Assist', 'new', () =>
    import('./platform/status-incidents').then((m) => m.ArStatusIncidents),
  ),
  formPage('platform/status/:id/edit', 'Update incident · MNI Assist', 'edit', () =>
    import('./platform/status-incidents').then((m) => m.ArStatusIncidents),
  ),
];
