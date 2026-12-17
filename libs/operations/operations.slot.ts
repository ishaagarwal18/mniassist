import { createSlot } from '@autoreach/core/slots/slot';

/** Panels the operations module shows but later modules own: `bill-spa` (accounting): the OEM special-price check on a vendor bill. */
export const OPERATIONS_SLOT = createSlot('operations');
export const OPERATIONS_PANELS = ['bill-spa'] as const;
