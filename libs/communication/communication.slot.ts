import { createSlot } from '@autoreach/core/slots/slot';

/**
 * Panels the communication module shows but later modules own. Ids: `at-risk` (crm), `site-twins` (crm), `reorder-link` (service), `projects` (operations),
 * `call-dialog` and `voice-agent-dialog` (voice). Each owner provides its panels in its `<module>.slots.ts`.
 */
export const COMMUNICATION_SLOT = createSlot('communication');
export const COMMUNICATION_PANELS = [
  'at-risk',
  'reorder-link',
  'projects',
  'call-dialog',
  'voice-agent-dialog',
  'site-twins',
] as const;
