import { inject } from '@angular/core';
import { Route, Router, Routes } from '@angular/router';
import { HostBrandStore } from '@autoreach/core/services/host-brand.store';
import { environment } from '@env/environment';
import { appAuthGuard } from '@autoreach/core/auth/auth.guard';
import { navAccessGuard } from '@autoreach/layout/nav-access.guard';
import { platformRoutes } from './features/platform/platform.routes';
import { communicationRoutes } from './features/communication/communication.routes';
import { billingRoutes } from './features/billing/billing.routes';
import { engagementRoutes } from './features/engagement/engagement.routes';
import { crmRoutes } from './features/crm/crm.routes';
import { analyticsRoutes } from './features/analytics/analytics.routes';
import { operationsRoutes } from './features/operations/operations.routes';
import { serviceRoutes } from './features/service/service.routes';
import { accountingRoutes } from './features/accounting/accounting.routes';
import { voiceRoutes } from './features/voice/voice.routes';
import { onboardingRoutes } from './features/onboarding/onboarding.routes';

const loginPage: Route = {
  title: 'Sign in · MNI Assist',
  loadComponent: () => import('./features/platform/account/login').then((m) => m.ArLogin),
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
    loadComponent: () => import('./features/onboarding/landing/landing').then((m) => m.ArLanding),
  },
  { path: 'account/login', ...loginPage },
  { path: 'login', ...loginPage },
  {
    // The public status page (T-19): no sign-in and no shell, so it opens when sign-in is what is broken.
    path: 'status',
    title: 'System status · MNI Assist',
    loadComponent: () =>
      import('./features/platform/status/status-page').then((m) => m.ArStatusPage),
  },
  {
    // Where Google / Microsoft send the browser back after "Sign in with…" (M01-7).
    path: 'login/external',
    title: 'Signing in · MNI Assist',
    loadComponent: () =>
      import('./features/platform/account/external-login-callback').then(
        (m) => m.ArExternalLoginCallback,
      ),
  },
  {
    path: 'signup',
    title: 'Create a workspace · MNI Assist',
    loadComponent: () => import('./features/platform/account/signup').then((m) => m.ArSignup),
  },
  {
    path: 'api-onboarding',
    title: 'WhatsApp API onboarding · MNI Assist',
    loadComponent: () =>
      import('./features/onboarding/landing/api-customer-onboarding').then(
        (m) => m.ArApiCustomerOnboarding,
      ),
  },
  {
    // The API customer's own page: signed in by an emailed code, no AutoReach login and no app shell.
    path: 'api-portal',
    title: 'API portal · MNI Assist',
    loadComponent: () =>
      import('./features/onboarding/landing/api-portal').then((m) => m.ArApiPortal),
  },
  {
    path: 'forgot-password',
    title: 'Reset your password · MNI Assist',
    loadComponent: () =>
      import('./features/platform/account/forgot-password').then((m) => m.ArForgotPassword),
  },
  {
    path: 'reset-password',
    title: 'Choose a new password · MNI Assist',
    loadComponent: () =>
      import('./features/platform/account/reset-password').then((m) => m.ArResetPassword),
  },
  {
    // Where an invitation email's link lands (WorkspaceMemberAppService builds it): no login, no shell.
    path: 'accept-invitation',
    title: 'Join your team · MNI Assist',
    loadComponent: () =>
      import('./features/platform/account/accept-invitation').then((m) => m.ArAcceptInvitation),
  },
  {
    path: 'confirm-email',
    title: 'Confirm your email · MNI Assist',
    loadComponent: () =>
      import('./features/platform/account/confirm-email').then((m) => m.ArConfirmEmail),
  },
  {
    // The customer's page to sign a FAT, SAT or commissioning certificate: no login, no app shell.
    path: 'sign/test/:token',
    title: 'Sign the certificate · MNI Assist',
    loadComponent: () =>
      import('./features/service/signing/test-signing').then((m) => m.ArTestSigning),
  },
  {
    // The customer's signing page: no login, no app shell. The link is the credential.
    path: 'sign/:token',
    title: 'Review and sign · MNI Assist',
    loadComponent: () =>
      import('./features/service/signing/quote-signing').then((m) => m.ArQuoteSigning),
  },
  {
    // A lead-capture form's public page: no login, no app shell. The address is all a visitor holds.
    path: 'f/:code',
    title: 'Enquiry form',
    loadComponent: () => import('./features/crm/forms/public-form').then((m) => m.ArPublicForm),
  },
  {
    // A customer's pay page, from the link sent in their conversation: no login, no app shell.
    path: 'pay/:token',
    title: 'Pay securely',
    loadComponent: () => import('./features/billing/payments/pay-page').then((m) => m.ArPayPage),
  },
  {
    // The public "raise a ticket" page: no login, no app shell, the same way a lead-capture form's page works.
    path: 't/:code',
    title: 'Raise a ticket',
    loadComponent: () =>
      import('./features/service/helpdesk/ticket-portal').then((m) => m.ArTicketPortal),
  },
  {
    // The page a machine's QR sticker opens: no login, no app shell. Report a breakdown, ask for service, see cover after a WhatsApp code.
    path: 'm/:token',
    title: 'Machine service',
    loadComponent: () =>
      import('./features/service/machine-scan/scan-page').then((m) => m.ArMachineScanPage),
  },
  {
    // A customer's spares re-order page, from their personal WhatsApp link: no login, no app shell. A code to their WhatsApp opens it.
    path: 'r/:token',
    title: 'Re-order spares',
    loadComponent: () => import('./features/crm/reorder/reorder-page').then((m) => m.ArReorderPage),
  },
  {
    // A distributor's password sign-in page for the re-order portal: number and password, or a WhatsApp code to set one.
    path: 'reorder/:code',
    title: 'Sign in · Re-order spares',
    loadComponent: () =>
      import('./features/crm/reorder/reorder-sign-in').then((m) => m.ArReorderSignIn),
  },
  {
    // A distributor's public catalogue: anyone looks up parts and sends an enquiry. No login, no app shell.
    path: 'catalogue/:code',
    title: 'Spares catalogue',
    loadComponent: () =>
      import('./features/crm/reorder/catalogue-page').then((m) => m.ArCataloguePage),
  },
  {
    path: 'roi',
    title: 'ROI calculator · MNI Assist',
    loadComponent: () =>
      import('./features/onboarding/landing/roi-calculator').then((m) => m.ArRoiCalculator),
  },
  {
    path: 'industries',
    title: 'Industries · MNI Assist',
    loadComponent: () =>
      import('./features/onboarding/landing/industry-page').then((m) => m.ArIndustryPage),
  },
  {
    path: 'industries/:segment',
    title: 'Industries · MNI Assist',
    loadComponent: () =>
      import('./features/onboarding/landing/industry-page').then((m) => m.ArIndustryPage),
  },
  {
    path: 'privacy',
    title: 'Privacy Policy · MNI Assist',
    loadComponent: () =>
      import('./features/platform/legal/privacy-policy').then((m) => m.ArPrivacyPolicy),
  },
  {
    path: 'terms',
    title: 'Terms of Service · MNI Assist',
    loadComponent: () =>
      import('./features/platform/legal/terms-of-service').then((m) => m.ArTermsOfService),
  },
  // The newsletter's email links: the page posts the token (a GET from a mail scanner changes nothing).
  {
    path: 'newsletter/confirm',
    title: 'Confirm subscription · MNI Assist',
    data: { mode: 'confirm' },
    loadComponent: () =>
      import('./features/engagement/newsletter/newsletter-link-page').then(
        (m) => m.ArNewsletterLinkPage,
      ),
  },
  {
    path: 'newsletter/unsubscribe',
    title: 'Unsubscribe · MNI Assist',
    data: { mode: 'unsubscribe' },
    loadComponent: () =>
      import('./features/engagement/newsletter/newsletter-link-page').then(
        (m) => m.ArNewsletterLinkPage,
      ),
  },
  {
    // The field engineer's phone app: signed in, but no app shell. Works offline once loaded.
    path: 'field',
    title: 'Field · MNI Assist',
    canActivate: [appAuthGuard, navAccessGuard],
    loadComponent: () => import('./features/service/field/field').then((m) => m.ArField),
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
      ...crmRoutes,
      ...analyticsRoutes,
      ...operationsRoutes,
      ...serviceRoutes,
      ...accountingRoutes,
      ...voiceRoutes,
      ...onboardingRoutes,
    ],
  },
  {
    path: '**',
    title: 'Page not found · MNI Assist',
    loadComponent: () =>
      import('./features/platform/not-found/not-found').then((m) => m.ArNotFound),
  },
];
