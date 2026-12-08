import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { COMMUNICATION_SLOT } from '@autoreach/communication/slot';

/** What operations provides to earlier modules. */
export const operationsSlots = [
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'projects',
    load: () => import('./projects/account-projects').then((m) => m.ArAccountProjects),
  }),
];
