import { ContactPhoneRole } from '@autoreach/api/contacts/contact-phone-role.enum';
import type { ContactPhoneNumberDto } from '@autoreach/api/contacts/models';

/** Where an extra number stands: may be called, still waiting for someone to record that it is registered for calls, or asked to stop. */
export type NumberState = 'callable' | 'pending' | 'optedOut';

export function numberState(
  n: Pick<ContactPhoneNumberDto, 'optedOutAtUtc' | 'canBeCalled'>,
): NumberState {
  if (n.optedOutAtUtc) return 'optedOut';
  return n.canBeCalled ? 'callable' : 'pending';
}

export const ROLES: readonly ContactPhoneRole[] = [
  ContactPhoneRole.Accounts,
  ContactPhoneRole.Purchase,
  ContactPhoneRole.Owner,
  ContactPhoneRole.Secondary,
  ContactPhoneRole.Other,
];

export const ROLE_LABEL: Record<ContactPhoneRole, string> = {
  [ContactPhoneRole.Secondary]: 'Secondary',
  [ContactPhoneRole.Accounts]: 'Accounts',
  [ContactPhoneRole.Purchase]: 'Purchase',
  [ContactPhoneRole.Owner]: 'Owner',
  [ContactPhoneRole.Other]: 'Other',
};
