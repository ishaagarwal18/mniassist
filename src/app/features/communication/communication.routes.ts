import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { formPage } from '../../route-helpers';

/** Routes of the Communication core module (communication): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const communicationRoutes: Routes = [
  {
    path: 'inbox',
    data: { preload: true },
    title: 'Inbox · MNI Assist',
    loadComponent: () => import('./inbox/inbox').then((m) => m.ArInbox),
  },
  {
    path: 'contacts',
    data: { preload: true },
    title: 'Contacts · MNI Assist',
    loadComponent: () => import('./contacts/contacts').then((m) => m.ArContacts),
  },
  {
    path: 'contacts/new',
    title: 'New Contact · MNI Assist',
    loadComponent: () => import('./contacts/contact-form').then((m) => m.ArContactForm),
  },
  {
    path: 'contacts/:id/edit',
    title: 'Edit Contact · MNI Assist',
    loadComponent: () => import('./contacts/contact-form').then((m) => m.ArContactForm),
  },
  {
    path: 'contacts/segments',
    title: 'Audience builder · MNI Assist',
    loadComponent: () => import('./contacts/segments').then((m) => m.ArSegments),
  },
  {
    path: 'contacts/accounts',
    title: 'Accounts · MNI Assist',
    loadComponent: () => import('./contacts/accounts').then((m) => m.ArAccounts),
  },
  {
    path: 'contacts/accounts/new',
    title: 'New Account · MNI Assist',
    loadComponent: () => import('./contacts/account-form').then((m) => m.ArAccountForm),
  },
  {
    path: 'contacts/accounts/credit',
    title: 'Buyers & credit · MNI Assist',
    loadComponent: () => import('./contacts/account-credit').then((m) => m.ArAccountCredit),
  },
  {
    path: 'contacts/accounts/:accountId/rollup',
    title: 'Account roll-up · MNI Assist',
    loadComponent: () => import('./contacts/account-rollup').then((m) => m.ArAccountRollup),
  },
  {
    path: 'contacts/accounts/:accountId/edit',
    title: 'Edit Account · MNI Assist',
    loadComponent: () => import('./contacts/account-form').then((m) => m.ArAccountForm),
  },
  {
    path: 'contacts/360',
    title: 'Customer 360 · MNI Assist',
    loadComponent: () => import('./contacts/customer-360').then((m) => m.ArCustomer360),
  },
  {
    path: 'contacts/accounts/:accountId/360',
    title: 'Customer 360 · MNI Assist',
    loadComponent: () => import('./contacts/customer-360').then((m) => m.ArCustomer360),
  },
  {
    path: 'contacts/:id/message',
    title: 'Message customer · MNI Assist',
    loadComponent: () => import('./contacts/customer-message').then((m) => m.ArCustomerMessage),
  },
  {
    path: 'contacts/:id/360',
    title: 'Customer 360 · MNI Assist',
    loadComponent: () => import('./contacts/customer-360').then((m) => m.ArCustomer360),
  },
  {
    path: 'contacts/duplicates',
    title: 'Duplicates · MNI Assist',
    loadComponent: () => import('./contacts/duplicates').then((m) => m.ArDuplicates),
  },
  {
    path: 'templates',
    title: 'Templates · MNI Assist',
    loadComponent: () => import('./templates/templates').then((m) => m.ArTemplates),
  },
  {
    path: 'templates/new',
    title: 'New template · MNI Assist',
    loadComponent: () => import('./templates/template-composer').then((m) => m.ArTemplateComposer),
  },
  {
    path: 'templates/:id/edit',
    title: 'Edit template · MNI Assist',
    loadComponent: () => import('./templates/template-composer').then((m) => m.ArTemplateComposer),
  },
  {
    path: 'account-health',
    title: 'Account health · MNI Assist',
    loadComponent: () => import('./contacts/account-health').then((m) => m.ArAccountHealth),
  },
  {
    path: 'compliance/dpdp',
    title: 'DPDP readiness · MNI Assist',
    loadComponent: () => import('./compliance/dpdp').then((m) => m.ArDpdp),
  },
  {
    path: 'compliance',
    title: 'Compliance · MNI Assist',
    loadComponent: () => import('./compliance/compliance').then((m) => m.ArCompliance),
  },
  formPage('compliance/requests/new', 'Log a DPDP request · MNI Assist', 'new', () =>
    import('./compliance/compliance').then((m) => m.ArCompliance),
  ),
  formPage('compliance/breaches/new', 'Log a data breach', 'breach', () =>
    import('./compliance/compliance').then((m) => m.ArCompliance),
  ),
  {
    path: 'canned-replies',
    title: 'Canned replies · MNI Assist',
    loadComponent: () => import('./inbox/canned-replies').then((m) => m.ArCannedReplies),
  },
  { path: 'compliance/breaches/:id', redirectTo: 'compliance', pathMatch: 'full' },
  {
    path: 'channels',
    title: 'Channels · MNI Assist',
    loadComponent: () => import('./channels/channels').then((m) => m.ArChannels),
  },
  formPage('channels/connect', 'Connect channel', 'connect', () =>
    import('./channels/channels').then((m) => m.ArChannels),
  ),
  formPage('channels/:id/voice-agent', 'Voice agent', 'voice-agent', () =>
    import('./channels/channels').then((m) => m.ArChannels),
  ),
  {
    path: 'channels/social',
    title: 'Messenger & Instagram · MNI Assist',
    loadComponent: () => import('./channels/social-channels').then((m) => m.ArSocialChannels),
  },
  {
    // Meta returns here after Facebook Login (Messenger:Api:RedirectUri).
    path: 'messenger/oauth-callback',
    title: 'Connecting Messenger · MNI Assist',
    data: { callback: 'messenger', authenticatedOnly: true },
    loadComponent: () => import('./channels/social-channels').then((m) => m.ArSocialChannels),
  },
  {
    // Meta returns here after Instagram Business Login (Instagram:Api:RedirectUri).
    path: 'instagram/oauth-callback',
    title: 'Connecting Instagram · MNI Assist',
    data: { callback: 'instagram', authenticatedOnly: true },
    loadComponent: () => import('./channels/social-channels').then((m) => m.ArSocialChannels),
  },
  {
    path: 'channels/sms',
    title: 'SMS set-up · MNI Assist',
    loadComponent: () => import('./channels/sms-setup').then((m) => m.ArSmsSetup),
  },
  {
    path: 'channels/:id/health',
    title: 'Number health · MNI Assist',
    loadComponent: () => import('./channels/number-health').then((m) => m.ArNumberHealth),
  },
  {
    path: 'channels/numbers',
    title: 'Display name & PIN · MNI Assist',
    loadComponent: () => import('./channels/numbers').then((m) => m.ArNumbers),
  },
  formPage('channels/numbers/connect', 'Connect number', 'connect', () =>
    import('./channels/numbers').then((m) => m.ArNumbers),
  ),
  formPage('channels/numbers/:id/release', 'Release number', 'release', () =>
    import('./channels/numbers').then((m) => m.ArNumbers),
  ),
  {
    path: 'channels/telecom',
    title: 'Telecom & Reseller Numbers · MNI Assist',
    loadComponent: () => import('./channels/telecom').then((m) => m.ArTelecom),
  },
  formPage('channels/telecom/new', 'Add telecom number', 'new', () =>
    import('./channels/telecom').then((m) => m.ArTelecom),
  ),
  formPage('channels/telecom/settings', 'Telecom settings', 'settings', () =>
    import('./channels/telecom').then((m) => m.ArTelecom),
  ),
  formPage('channels/telecom/allocate/:id', 'Allocate telecom number', 'allocate', () =>
    import('./channels/telecom').then((m) => m.ArTelecom),
  ),
  formPage('channels/telecom/release/:id', 'Release telecom number', 'release', () =>
    import('./channels/telecom').then((m) => m.ArTelecom),
  ),
  formPage('channels/telecom/audit', 'Compliance audit report', 'audit', () =>
    import('./channels/telecom').then((m) => m.ArTelecom),
  ),
  {
    path: 'channels/lead-forms',
    title: 'Lead forms · MNI Assist',
    loadComponent: () => import('./channels/lead-forms').then((m) => m.ArLeadForms),
  },
  {
    // Facebook sends the person back here after "Connect a Facebook Page".
    path: 'channels/lead-forms/callback',
    title: 'Lead forms · MNI Assist',
    loadComponent: () => import('./channels/lead-forms').then((m) => m.ArLeadForms),
  },
  {
    path: 'channels/widget',
    title: 'Chat links & QR · MNI Assist',
    loadComponent: () => import('./channels/chat-widgets').then((m) => m.ArChatWidgets),
  },
  {
    path: 'channels/migrate',
    title: 'Migrate a number · MNI Assist',
    loadComponent: () => import('./channels/migrate-number').then((m) => m.ArMigrateNumber),
  },
  {
    path: 'channels/catalogue',
    title: 'Catalogue · MNI Assist',
    loadComponent: () => import('./channels/catalogue').then((m) => m.ArCatalogue),
  },
  formPage('channels/catalogue/new', 'Add catalogue product', 'new', () =>
    import('./channels/catalogue').then((m) => m.ArCatalogue),
  ),
  formPage('channels/catalogue/from-products', 'Add from products', 'from-products', () =>
    import('./channels/catalogue').then((m) => m.ArCatalogue),
  ),
  formPage('channels/catalogue/:id/edit', 'Edit catalogue product', 'edit', () =>
    import('./channels/catalogue').then((m) => m.ArCatalogue),
  ),
  {
    path: 'channels/voice-ivr',
    title: 'Voice / IVR · MNI Assist',
    loadComponent: () => import('./channels/voice-ivr').then((m) => m.ArVoiceIvr),
  },
  {
    path: 'channels/voice-ivr/prompts/new',
    title: 'New IVR Prompt · MNI Assist',
    loadComponent: () => import('./channels/ivr-prompt-page').then((m) => m.ArIvrPromptPage),
  },
  {
    path: 'channels/voice-ivr/prompts/:id',
    title: 'Edit IVR Prompt · MNI Assist',
    loadComponent: () => import('./channels/ivr-prompt-page').then((m) => m.ArIvrPromptPage),
  },
  {
    path: 'compliance/consent-text',
    title: 'Consent wording · MNI Assist',
    loadComponent: () => import('./compliance/consent-texts').then((m) => m.ArConsentTexts),
  },
  // Links notifications carry (NotificationManager actionRoute) that are not pages of their own. Kept last so
  // every real route (contacts/new, contacts/segments, enquiries/pipelines…) matches first.
  {
    path: 'contacts/exports/:id',
    title: 'Contact export · MNI Assist',
    loadComponent: () =>
      import('./contacts/contact-export-page').then((m) => m.ArContactExportPage),
  },
  { path: 'contacts/:id', redirectTo: 'contacts/:id/360', pathMatch: 'full' },
  {
    path: 'inbox/:id',
    pathMatch: 'full',
    redirectTo: ({ params }) =>
      inject(Router).createUrlTree(['/inbox'], { queryParams: { conversation: params['id'] } }),
  },
];
