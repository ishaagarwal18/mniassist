import { Routes } from '@angular/router';

/** Routes of the Engagement module (engagement): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const engagementRoutes: Routes = [
  {
    path: 'campaigns',
    title: 'Campaigns · MNI Assist',
    loadComponent: () => import('./campaigns/campaign-builder').then((m) => m.ArCampaignBuilder),
  },
  {
    path: 'campaigns/:id/ab-test',
    title: 'A/B test · MNI Assist',
    loadComponent: () => import('./campaigns/ab-test-page').then((m) => m.ArAbTestPage),
  },
  {
    path: 'campaigns/new',
    title: 'New Campaign · MNI Assist',
    loadComponent: () => import('./campaigns/campaign-form').then((m) => m.ArCampaignForm),
  },
  {
    path: 'automations',
    title: 'Automations · MNI Assist',
    loadComponent: () => import('./automations/automations').then((m) => m.ArAutomations),
  },
  {
    path: 'payment-reminders',
    title: 'Payment reminders · MNI Assist',
    loadComponent: () => import('./automations/dunning-schedule').then((m) => m.ArDunningSchedule),
  },
  {
    path: 'auto-replies',
    title: 'Auto-replies · MNI Assist',
    loadComponent: () => import('./automations/auto-replies').then((m) => m.ArAutoReplies),
  },
  {
    path: 'automations/:id',
    title: 'Automation builder · MNI Assist',
    loadComponent: () =>
      import('./automations/automation-builder').then((m) => m.ArAutomationBuilder),
  },
  {
    path: 'flows',
    title: 'Flows · MNI Assist',
    loadComponent: () => import('./flows/flows').then((m) => m.ArFlows),
  },
  {
    path: 'flows/:id',
    title: 'Flow designer · MNI Assist',
    loadComponent: () => import('./flows/flow-designer').then((m) => m.ArFlowDesigner),
  },
];
