/** The service module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const servicePages = {
  reorderPage: () => import('./reorder/reorder-page').then((m) => m.ArReorderPage),
  reorderSignIn: () => import('./reorder/reorder-sign-in').then((m) => m.ArReorderSignIn),
  cataloguePage: () => import('./reorder/catalogue-page').then((m) => m.ArCataloguePage),
  ticketPortal: () => import('./helpdesk/ticket-portal').then((m) => m.ArTicketPortal),
  machineScan: () => import('./machine-scan/scan-page').then((m) => m.ArMachineScanPage),
  field: () => import('./field/field').then((m) => m.ArField),
  fieldMachine: () => import('./field/field-machine').then((m) => m.ArFieldMachine),
};
