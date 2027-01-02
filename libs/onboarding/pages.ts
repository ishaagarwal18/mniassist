/** The onboarding module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const onboardingPages = {
  landing: () => import('./landing/landing').then((m) => m.ArLanding),
  publicRoutes: () => import('./public-pages.routes').then((m) => m.publicPageRoutes),
};

/** The first word of every address in public-pages.routes.ts; a spec keeps the two the same. */
export const PUBLIC_PAGE_PREFIXES = [
  'api-onboarding',
  'api-portal',
  'roi',
  'editions',
  'industries',
  'solutions',
  'compare',
  'resources',
  'security',
  'talk-to-us',
];
