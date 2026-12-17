import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { COMMUNICATION_SLOT } from '@autoreach/communication/slot';
import { CRM_SLOT } from '@autoreach/crm/slot';

/** What service provides to earlier modules. */
export const serviceSlots = [
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'reorder-link',
    load: () => import('./reorder/send-reorder-link').then((m) => m.ArSendReorderLink),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'reorder-link',
    load: () => import('./reorder/send-reorder-link').then((m) => m.ArSendReorderLink),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'enquiry-tickets',
    load: () => import('./helpdesk/enquiry-tickets').then((m) => m.ArEnquiryTickets),
  }),
];
