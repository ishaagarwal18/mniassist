import { accountingSlots } from '@autoreach/accounting/routes';
import { crmSlots } from '@autoreach/crm/routes';
import { digitaltwinSlots } from '@autoreach/digitaltwin/routes';
import { operationsSlots } from '@autoreach/operations/routes';
import { serviceSlots } from '@autoreach/service/routes';
import { voiceSlots } from '@autoreach/voice/routes';

/** Every slot panel a module provides to an earlier one. The shell lists them; each is loaded only when its slot renders. */
export const slotProviders = [
  ...crmSlots,
  ...operationsSlots,
  ...serviceSlots,
  ...accountingSlots,
  ...voiceSlots,
  ...digitaltwinSlots,
];
