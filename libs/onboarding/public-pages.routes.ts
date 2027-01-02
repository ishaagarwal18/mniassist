import { Routes } from '@angular/router';

const apiCustomerOnboarding = () =>
  import('./landing/api-customer-onboarding').then((m) => m.ArApiCustomerOnboarding);
const apiPortal = () => import('./landing/api-portal').then((m) => m.ArApiPortal);
const roiCalculator = () => import('./landing/roi-calculator').then((m) => m.ArRoiCalculator);
const editionPage = () => import('./landing/edition-page').then((m) => m.ArEditionPage);
const industryPage = () => import('./landing/industry-page').then((m) => m.ArIndustryPage);
const comparisonPage = () => import('./landing/comparison-page').then((m) => m.ArComparisonPage);
const resourcesPage = () => import('./landing/resources-page').then((m) => m.ArResourcesPage);
const securityPage = () => import('./landing/security-page').then((m) => m.ArSecurityPage);
const solutionPage = () => import('./landing/solution-page').then((m) => m.ArSolutionPage);
const talkToUs = () => import('./landing/talk-to-us').then((m) => m.ArTalkToUs);

/** The public pages besides the front page. Their first words are in PUBLIC_PAGE_PREFIXES (pages.ts). */
export const publicPageRoutes: Routes = [
  {
    path: 'api-onboarding',
    title: 'WhatsApp API onboarding · MNI Assist',
    loadComponent: apiCustomerOnboarding,
  },
  {
    // The API customer's own page: signed in by an emailed code, no AutoReach login and no app shell.
    path: 'api-portal',
    title: 'API portal · MNI Assist',
    loadComponent: apiPortal,
  },
  {
    path: 'roi',
    title: 'ROI calculator · MNI Assist',
    loadComponent: roiCalculator,
  },
  {
    path: 'editions',
    title: 'Editions · MNI Assist',
    loadComponent: editionPage,
  },
  {
    path: 'editions/:slug',
    title: 'Editions · MNI Assist',
    loadComponent: editionPage,
  },
  {
    path: 'industries',
    title: 'Industries · MNI Assist',
    loadComponent: industryPage,
  },
  {
    path: 'industries/:segment',
    title: 'Industries · MNI Assist',
    loadComponent: industryPage,
  },
  {
    path: 'solutions/amc-renewals',
    title: 'AMC renewal software · MNI Assist',
    data: { solution: 'amc-renewals' },
    loadComponent: solutionPage,
  },
  {
    path: 'solutions/whatsapp-quotations',
    title: 'WhatsApp quotation software · MNI Assist',
    data: { solution: 'whatsapp-quotations' },
    loadComponent: solutionPage,
  },
  {
    path: 'solutions/collection-calls',
    title: 'AI payment collection calls · MNI Assist',
    data: { solution: 'collection-calls' },
    loadComponent: solutionPage,
  },
  {
    path: 'compare/crm',
    title: 'MNI Assist or a generic CRM · MNI Assist',
    data: { comparison: 'crm' },
    loadComponent: comparisonPage,
  },
  {
    path: 'compare/whatsapp-api',
    title: 'MNI Assist or a WhatsApp API provider · MNI Assist',
    data: { comparison: 'whatsapp-api' },
    loadComponent: comparisonPage,
  },
  {
    path: 'compare/amc-spreadsheets',
    title: 'AMC tracking: spreadsheet or MNI Assist · MNI Assist',
    data: { comparison: 'amc-spreadsheets' },
    loadComponent: comparisonPage,
  },
  {
    path: 'resources',
    title: 'Free AMC tracker and call scripts · MNI Assist',
    loadComponent: resourcesPage,
  },
  {
    path: 'security',
    title: 'Security · MNI Assist',
    loadComponent: securityPage,
  },
  {
    path: 'talk-to-us',
    title: 'Talk to us · MNI Assist',
    loadComponent: talkToUs,
  },
];