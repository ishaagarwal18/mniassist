import { createSlot } from '@autoreach/core/slots/slot';

/** Panels the crm module shows but later modules own: `enquiry-calls` (voice), `enquiry-tickets` and `reorder-link` (service), and the machine page's twin tabs (digitaltwin). */
export const CRM_SLOT = createSlot('crm');
export const CRM_PANELS = [
  'enquiry-calls',
  'enquiry-tickets',
  'reorder-link',
  'machine-overview',
  'machine-live',
  'machine-documents',
  'machine-timeline',
] as const;
