import { createSlot } from '@autoreach/core/slots/slot';

/** Panels the crm module shows but later modules own: `enquiry-calls` (voice) and `enquiry-tickets` (service). */
export const CRM_SLOT = createSlot('crm');
export const CRM_PANELS = ['enquiry-calls', 'enquiry-tickets'] as const;
