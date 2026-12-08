/** The platform module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const platformPages = {
  login: () => import('./account/login').then((m) => m.ArLogin),
  status: () => import('./status/status-page').then((m) => m.ArStatusPage),
  externalLoginCallback: () =>
    import('./account/external-login-callback').then((m) => m.ArExternalLoginCallback),
  signup: () => import('./account/signup').then((m) => m.ArSignup),
  forgotPassword: () => import('./account/forgot-password').then((m) => m.ArForgotPassword),
  resetPassword: () => import('./account/reset-password').then((m) => m.ArResetPassword),
  acceptInvitation: () => import('./account/accept-invitation').then((m) => m.ArAcceptInvitation),
  confirmEmail: () => import('./account/confirm-email').then((m) => m.ArConfirmEmail),
  testSigning: () => import('./signing/test-signing').then((m) => m.ArTestSigning),
  quoteSigning: () => import('./signing/quote-signing').then((m) => m.ArQuoteSigning),
  privacyPolicy: () => import('./legal/privacy-policy').then((m) => m.ArPrivacyPolicy),
  termsOfService: () => import('./legal/terms-of-service').then((m) => m.ArTermsOfService),
  notFound: () => import('./not-found/not-found').then((m) => m.ArNotFound),
};
