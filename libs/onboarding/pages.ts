/** The onboarding module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const onboardingPages = {
  landing: () => import('./landing/landing').then((m) => m.ArLanding),
  apiCustomerOnboarding: () =>
    import('./landing/api-customer-onboarding').then((m) => m.ArApiCustomerOnboarding),
  apiPortal: () => import('./landing/api-portal').then((m) => m.ArApiPortal),
  roiCalculator: () => import('./landing/roi-calculator').then((m) => m.ArRoiCalculator),
  editionPage: () => import('./landing/edition-page').then((m) => m.ArEditionPage),
  industryPage: () => import('./landing/industry-page').then((m) => m.ArIndustryPage),
  comparisonPage: () => import('./landing/comparison-page').then((m) => m.ArComparisonPage),
  resourcesPage: () => import('./landing/resources-page').then((m) => m.ArResourcesPage),
  securityPage: () => import('./landing/security-page').then((m) => m.ArSecurityPage),
  solutionPage: () => import('./landing/solution-page').then((m) => m.ArSolutionPage),
};
