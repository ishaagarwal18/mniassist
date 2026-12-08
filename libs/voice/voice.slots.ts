import { provideSlotPanel } from '@autoreach/core/slots/slot';
import { COMMUNICATION_SLOT } from '@autoreach/communication/slot';
import { CRM_SLOT } from '@autoreach/crm/slot';

/** What voice provides to earlier modules. */
export const voiceSlots = [
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'call-dialog',
    load: () => import('./calls/call-dialog').then((m) => m.ArCallDialog),
  }),
  provideSlotPanel(COMMUNICATION_SLOT, {
    id: 'voice-agent-dialog',
    load: () => import('./calls/voice-agent-dialog').then((m) => m.ArVoiceAgentDialog),
  }),
  provideSlotPanel(CRM_SLOT, {
    id: 'enquiry-calls',
    load: () => import('./calls/enquiry-calls').then((m) => m.ArEnquiryCalls),
  }),
];
