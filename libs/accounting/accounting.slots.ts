import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { OPERATIONS_SLOT } from '@autoreach/operations/slot';

/** What accounting provides to earlier modules. */
export const accountingSlots = [
  provideSlotPanel(OPERATIONS_SLOT, {
    id: 'bill-spa',
    load: () => import('./oem/bill-spa-panel').then((m) => m.ArBillSpaPanel),
  }),
];
