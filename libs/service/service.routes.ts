import { Routes } from '@angular/router';

/** Routes of the Service & support module (service): the screens it owns inside the app shell. Order is the original order. Map: docs/architecture/modules.md in autoreach-api. */
export const serviceRoutes: Routes = [
  {
    path: 'field-service/amc',
    title: 'AMC contracts · MNI Assist',
    loadComponent: () =>
      import('./field-service/amc/amc-contracts').then((m) => m.AmcContractsComponent),
  },
  {
    path: 'field-service/amc/new',
    title: 'New AMC Contract · MNI Assist',
    loadComponent: () =>
      import('./field-service/amc/new-amc-contract-page').then((m) => m.ArNewAmcContractPage),
  },
  {
    path: 'field-service/amc/renew/:id',
    title: 'Renew AMC Contract · MNI Assist',
    loadComponent: () =>
      import('./field-service/amc/renew-amc-contract-page').then((m) => m.ArRenewAmcContractPage),
  },
  {
    path: 'field-service/amc/record-visit/:contractId/:visitId',
    title: 'Record Preventive Visit · MNI Assist',
    loadComponent: () =>
      import('./field-service/amc/record-amc-visit-page').then((m) => m.ArRecordAmcVisitPage),
  },
  {
    path: 'field-service/tickets',
    title: 'Field tickets · MNI Assist',
    loadComponent: () =>
      import('./field-service/tickets/field-service-tickets').then(
        (m) => m.FieldServiceTicketsComponent,
      ),
  },
  {
    path: 'field-service/tickets/new',
    title: 'Raise Service Ticket · MNI Assist',
    loadComponent: () =>
      import('./field-service/tickets/new-ticket-page').then((m) => m.ArNewFieldTicketPage),
  },
  {
    path: 'field-service/tickets/:id/assign',
    title: 'Assign Field Engineer · MNI Assist',
    loadComponent: () =>
      import('./field-service/tickets/assign-engineer-page').then((m) => m.ArAssignEngineerPage),
  },
  {
    path: 'field-service/tickets/:id/spares',
    title: 'Add Spare Parts · MNI Assist',
    loadComponent: () =>
      import('./field-service/tickets/add-spare-parts-page').then((m) => m.ArAddSparePartsPage),
  },
  {
    path: 'field-service/remote-maintenance',
    title: 'AI Remote Maintenance & Diagnostics · MNI Assist',
    loadComponent: () =>
      import('./field-service/remote-maintenance/remote-maintenance').then(
        (m) => m.ArRemoteMaintenance,
      ),
  },
  {
    path: 'field-service/remote-maintenance/new',
    title: 'New Diagnostic Session · MNI Assist',
    loadComponent: () =>
      import('./field-service/remote-maintenance/new-session-page').then(
        (m) => m.ArNewDiagnosticSessionPage,
      ),
  },
  {
    path: 'documents/fault-codes',
    title: 'Fault codes · MNI Assist',
    loadComponent: () => import('./helpdesk/fault-codes-page').then((m) => m.ArFaultCodesPage),
  },
  {
    path: 'helpdesk',
    title: 'Helpdesk · MNI Assist',
    loadComponent: () => import('./helpdesk/helpdesk').then((m) => m.ArHelpdesk),
  },
  {
    path: 'helpdesk/new',
    title: 'New Ticket · MNI Assist',
    loadComponent: () => import('./helpdesk/new-ticket-page').then((m) => m.ArNewTicketPage),
  },
  {
    path: 'helpdesk/settings',
    title: 'Helpdesk Settings · MNI Assist',
    loadComponent: () =>
      import('./helpdesk/helpdesk-settings-page').then((m) => m.ArHelpdeskSettingsPage),
  },
  {
    path: 'helpdesk/escalation',
    title: 'Breakdown escalation · MNI Assist',
    loadComponent: () => import('./helpdesk/escalation-page').then((m) => m.ArEscalationPage),
  },
  {
    path: 'helpdesk/:id',
    title: 'Ticket Details · MNI Assist',
    loadComponent: () => import('./helpdesk/ticket-detail-page').then((m) => m.ArTicketDetailPage),
  },
  {
    path: 'contacts/accounts/credit',
    title: 'Buyers & credit · MNI Assist',
    loadComponent: () => import('./reorder/account-credit').then((m) => m.ArAccountCredit),
  },
  {
    path: 'reorders',
    title: 'Re-orders · MNI Assist',
    loadComponent: () => import('./reorder/reorders').then((m) => m.ArReorders),
  },
  {
    path: 'reorders/send',
    title: 'Send a re-order link · MNI Assist',
    loadComponent: () => import('./reorder/reorder-send-page').then((m) => m.ArReorderSendPage),
  },
  {
    path: 'reorders/settings',
    title: 'Re-order portal settings · MNI Assist',
    loadComponent: () =>
      import('./reorder/reorder-settings-page').then((m) => m.ArReorderSettingsPage),
  },
  {
    path: 'reorders/dispatch/:quotationId',
    title: 'Dispatch an order · MNI Assist',
    loadComponent: () =>
      import('./reorder/reorder-dispatch-page').then((m) => m.ArReorderDispatchPage),
  },
];
