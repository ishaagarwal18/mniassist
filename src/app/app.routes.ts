import { inject } from '@angular/core';
import { Route, Router, Routes } from '@angular/router';
import { HostBrandStore } from '@autoreach/core/services/host-brand.store';
import { environment } from '@env/environment';
import { appAuthGuard } from '@autoreach/core/auth/auth.guard';
import { navAccessGuard } from '@autoreach/layout/nav-access.guard';
import { platformPages, platformRoutes } from '@autoreach/platform/routes';
import { communicationRoutes } from '@autoreach/communication/routes';
import { billingPages, billingRoutes } from '@autoreach/billing/routes';
import { engagementPages, engagementRoutes } from '@autoreach/engagement/routes';
import { crmPages, crmRoutes } from '@autoreach/crm/routes';
import { analyticsRoutes } from '@autoreach/analytics/routes';
import { operationsRoutes } from '@autoreach/operations/routes';
import { servicePages, serviceRoutes } from '@autoreach/service/routes';
import { digitaltwinPages, digitaltwinRoutes } from '@autoreach/digitaltwin/routes';
import { accountingRoutes } from '@autoreach/accounting/routes';
import { voiceRoutes } from '@autoreach/voice/routes';
import { onboardingPages, onboardingRoutes } from '@autoreach/onboarding/routes';
import { googleadsRoutes } from '@autoreach/googleads/routes';
import { linkedinRoutes } from '@autoreach/linkedin/routes';
import { inventoryRoutes } from '@autoreach/inventory/routes';
import { indiamartRoutes } from '@autoreach/indiamart/routes';

const loginPage: Route = {
  title: 'Sign in · MNI Assist',
  loadComponent: platformPages.login,
};

/** Every feature is lazily loaded — the shell and the design system are the
 *  only things in the initial bundle. */
export const routes: Routes = [
  ...(!environment.production
    ? [{ path: '', pathMatch: 'full' as const, redirectTo: 'welcome' }]
    : []),
  {
    // The public front page: what AutoReach is and what it costs. No login, no app shell.
    // Must stay ahead of the shell below, whose empty path would otherwise claim `/`.
    path: environment.production ? '' : 'welcome',
    pathMatch: 'full',
    // On a reseller's domain there is no platform front page: it opens on sign-in.
    canMatch: [
      () => (inject(HostBrandStore).isReseller() ? inject(Router).parseUrl('/login') : true),
    ],
    title: 'MNI Assist · AI Business Engagement Platform for Industrial Companies',
    loadComponent: onboardingPages.landing,
  },
  { path: 'account/login', ...loginPage },
  { path: 'login', ...loginPage },
  {
    // The public status page (T-19): no sign-in and no shell, so it opens when sign-in is what is broken.
    path: 'status',
    title: 'System status · MNI Assist',
    loadComponent: platformPages.status,
  },
  {
    // Where Google / Microsoft send the browser back after "Sign in with…" (M01-7).
    path: 'login/external',
    title: 'Signing in · MNI Assist',
    loadComponent: platformPages.externalLoginCallback,
  },
  {
    path: 'signup',
    title: 'Create a workspace · MNI Assist',
    loadComponent: platformPages.signup,
  },
  {
    path: 'api-onboarding',
    title: 'WhatsApp API onboarding · MNI Assist',
    loadComponent: onboardingPages.apiCustomerOnboarding,
  },
  {
    // The API customer's own page: signed in by an emailed code, no AutoReach login and no app shell.
    path: 'api-portal',
    title: 'API portal · MNI Assist',
    loadComponent: onboardingPages.apiPortal,
  },
  {
    path: 'forgot-password',
    title: 'Reset your password · MNI Assist',
    loadComponent: platformPages.forgotPassword,
  },
  {
    path: 'reset-password',
    title: 'Choose a new password · MNI Assist',
    loadComponent: platformPages.resetPassword,
  },
  {
    // Where an invitation email's link lands (WorkspaceMemberAppService builds it): no login, no shell.
    path: 'accept-invitation',
    title: 'Join your team · MNI Assist',
    loadComponent: platformPages.acceptInvitation,
  },
  {
    path: 'confirm-email',
    title: 'Confirm your email · MNI Assist',
    loadComponent: platformPages.confirmEmail,
  },
  {
    // The customer's page to sign a FAT, SAT or commissioning certificate: no login, no app shell.
    path: 'sign/test/:token',
    title: 'Sign the certificate · MNI Assist',
    loadComponent: platformPages.testSigning,
  },
  {
    // The customer's signing page: no login, no app shell. The link is the credential.
    path: 'sign/:token',
    title: 'Review and sign · MNI Assist',
    loadComponent: platformPages.quoteSigning,
  },
  {
    // A lead-capture form's public page: no login, no app shell. The address is all a visitor holds.
    path: 'f/:code',
    title: 'Enquiry form',
    loadComponent: crmPages.publicForm,
  },
  {
    // A customer's pay page, from the link sent in their conversation: no login, no app shell.
    path: 'pay/:token',
    title: 'Pay securely',
    loadComponent: billingPages.payPage,
  },
  {
    // The public "raise a ticket" page: no login, no app shell, the same way a lead-capture form's page works.
    path: 't/:code',
    title: 'Raise a ticket',
    loadComponent: servicePages.ticketPortal,
  },
  {
    // The page a machine's QR sticker opens: no login, no app shell. Report a breakdown, ask for service, see cover after a WhatsApp code.
    path: 'm/:token',
    title: 'Machine service',
    loadComponent: servicePages.machineScan,
  },
  {
    // A customer's spares re-order page, from their personal WhatsApp link: no login, no app shell. A code to their WhatsApp opens it.
    path: 'r/:token',
    title: 'Re-order spares',
    loadComponent: servicePages.reorderPage,
  },
  {
    // A distributor's password sign-in page for the re-order portal: number and password, or a WhatsApp code to set one.
    path: 'reorder/:code',
    title: 'Sign in · Re-order spares',
    loadComponent: servicePages.reorderSignIn,
  },
  {
    // A distributor's public catalogue: anyone looks up parts and sends an enquiry. No login, no app shell.
    path: 'catalogue/:code',
    title: 'Spares catalogue',
    loadComponent: servicePages.cataloguePage,
  },
  {
    path: 'roi',
    title: 'ROI calculator · MNI Assist',
    loadComponent: onboardingPages.roiCalculator,
  },
  {
    path: 'editions',
    title: 'Editions · MNI Assist',
    loadComponent: onboardingPages.editionPage,
  },
  {
    path: 'editions/:slug',
    title: 'Editions · MNI Assist',
    loadComponent: onboardingPages.editionPage,
  },
  {
    path: 'industries',
    title: 'Industries · MNI Assist',
    loadComponent: onboardingPages.industryPage,
  },
  {
    path: 'industries/:segment',
    title: 'Industries · MNI Assist',
    loadComponent: onboardingPages.industryPage,
  },
  {
    path: 'solutions/amc-renewals',
    title: 'AMC renewal software · MNI Assist',
    data: { solution: 'amc-renewals' },
    loadComponent: onboardingPages.solutionPage,
  },
  {
    path: 'solutions/whatsapp-quotations',
    title: 'WhatsApp quotation software · MNI Assist',
    data: { solution: 'whatsapp-quotations' },
    loadComponent: onboardingPages.solutionPage,
  },
  {
    path: 'solutions/collection-calls',
    title: 'AI payment collection calls · MNI Assist',
    data: { solution: 'collection-calls' },
    loadComponent: onboardingPages.solutionPage,
  },
  {
    path: 'compare/crm',
    title: 'MNI Assist or a generic CRM · MNI Assist',
    data: { comparison: 'crm' },
    loadComponent: onboardingPages.comparisonPage,
  },
  {
    path: 'compare/whatsapp-api',
    title: 'MNI Assist or a WhatsApp API provider · MNI Assist',
    data: { comparison: 'whatsapp-api' },
    loadComponent: onboardingPages.comparisonPage,
  },
  {
    path: 'compare/amc-spreadsheets',
    title: 'AMC tracking: spreadsheet or MNI Assist · MNI Assist',
    data: { comparison: 'amc-spreadsheets' },
    loadComponent: onboardingPages.comparisonPage,
  },
  {
    path: 'resources',
    title: 'Free AMC tracker and call scripts · MNI Assist',
    loadComponent: onboardingPages.resourcesPage,
  },
  {
    path: 'security',
    title: 'Security · MNI Assist',
    loadComponent: onboardingPages.securityPage,
  },
  {
    path: 'privacy',
    title: 'Privacy Policy · MNI Assist',
    loadComponent: platformPages.privacyPolicy,
  },
  {
    path: 'terms',
    title: 'Terms of Service · MNI Assist',
    loadComponent: platformPages.termsOfService,
  },
  // The newsletter's email links: the page posts the token (a GET from a mail scanner changes nothing).
  {
    path: 'newsletter/confirm',
    title: 'Confirm subscription · MNI Assist',
    data: { mode: 'confirm' },
    loadComponent: engagementPages.newsletterLink,
  },
  {
    path: 'newsletter/unsubscribe',
    title: 'Unsubscribe · MNI Assist',
    data: { mode: 'unsubscribe' },
    loadComponent: engagementPages.newsletterLink,
  },
  {
    // The field engineer's phone app: signed in, but no app shell. Works offline once loaded.
    path: 'field',
    title: 'Field · MNI Assist',
    canActivate: [appAuthGuard, navAccessGuard],
    loadComponent: servicePages.field,
  },
  {
    // One machine's twin on the phone: reached from a job or the machine page, by an engineer who is signed in.
    path: 'field/machine/:id',
    title: 'Machine · MNI Assist',
    canActivate: [appAuthGuard, navAccessGuard],
    loadComponent: digitaltwinPages.fieldMachine,
  },
  {
    path: '',
    // Lazy like every screen: the shell brings the sidebar, call bars and SignalR,
    // which a visitor to the public pages (landing, sign-in, pay links) never needs.
    loadComponent: () => import('@autoreach/layout/app-shell').then((m) => m.ArAppShell),
    canActivate: [appAuthGuard],
    canActivateChild: [appAuthGuard, navAccessGuard],
    children: [
      ...platformRoutes,
      ...communicationRoutes,
      ...billingRoutes,
      ...engagementRoutes,
      // Before crmRoutes: its `installed-base/sites` must be tried before the machine page's `installed-base/:id`.
      ...digitaltwinRoutes,
      ...crmRoutes,
      ...analyticsRoutes,
      ...operationsRoutes,
      ...serviceRoutes,
      ...accountingRoutes,
      ...voiceRoutes,
      ...onboardingRoutes,
      ...googleadsRoutes,
      ...linkedinRoutes,
      ...indiamartRoutes,
      ...inventoryRoutes,
    ],
  },
  {
    path: '**',
    title: 'Page not found · MNI Assist',
    loadComponent: platformPages.notFound,
  },
];
