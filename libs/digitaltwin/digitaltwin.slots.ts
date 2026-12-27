import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { COMMUNICATION_SLOT } from '@autoreach/communication/slot';
import { CRM_SLOT } from '@autoreach/crm/slot';

/** What the digital twin provides to earlier modules: the machine page's twin tabs (crm) and the account's site twins (communication). */
export const digitaltwinSlots = [
  provideSlotPanel(CRM_SLOT, {
    id: 'machine-overview',
    load: () => import('./machine/machine-overview').then((m) => m.ArMachineOverview),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'machine-live',
    load: () => import('./machine/machine-live').then((m) => m.ArMachineLive),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'machine-documents',
    load: () => import('./machine/machine-documents').then((m) => m.ArMachineDocuments),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'machine-timeline',
    load: () => import('./machine/machine-timeline').then((m) => m.ArMachineTimeline),
  }),
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'site-twins',
    load: () => import('./sites/account-sites').then((m) => m.ArAccountSites),
  }),
];
