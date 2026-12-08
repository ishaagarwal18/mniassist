import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { CRM_SLOT } from '@autoreach/crm/slot';

/** What service provides to earlier modules. */
export const serviceSlots = [
  provideSlotPanel(CRM_SLOT, {
    id: 'enquiry-tickets',
    load: () => import('./helpdesk/enquiry-tickets').then((m) => m.ArEnquiryTickets),
  }),
];
