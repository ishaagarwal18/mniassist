import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { COMMUNICATION_SLOT } from '@autoreach/communication/slot';

/** What crm provides to earlier modules. */
export const crmSlots = [
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'at-risk',
    load: () => import('./pipeline/obsolescence/at-risk-card').then((m) => m.ArAtRiskCard),
  }),
];
