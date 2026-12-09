/** The service module's public pages, as lazy loaders: the shell routes to them without importing the pages. */
export const servicePages = {
  ticketPortal: () => import('./helpdesk/ticket-portal').then((m) => m.ArTicketPortal),
  machineScan: () => import('./machine-scan/scan-page').then((m) => m.ArMachineScanPage),
  field: () => import('./field/field').then((m) => m.ArField),
  fieldMachine: () => import('./field/field-machine').then((m) => m.ArFieldMachine),
};
