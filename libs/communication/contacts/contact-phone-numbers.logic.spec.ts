import { ContactPhoneRole } from '@autoreach/api/contacts/contact-phone-role.enum';

import { numberState, ROLE_LABEL, ROLES } from './contact-phone-numbers.logic';

describe('extra phone numbers', () => {
  it('says whether a number may be called, is waiting to be authorised, or asked to stop', () => {
    expect(numberState({ canBeCalled: true })).toBe('callable');
    expect(numberState({ canBeCalled: false })).toBe('pending');
    expect(numberState({})).toBe('pending');
    // An opt-out wins over everything else on the row.
    expect(numberState({ canBeCalled: true, optedOutAtUtc: '2026-12-13T05:00:00Z' })).toBe(
      'optedOut',
    );
    expect(numberState({ canBeCalled: false, optedOutAtUtc: '2026-12-13T05:00:00Z' })).toBe(
      'optedOut',
    );
  });

  it('labels every role, and offers each one once', () => {
    expect(new Set(ROLES).size).toBe(ROLES.length);
    for (const role of ROLES) expect(ROLE_LABEL[role]).toBeTruthy();
    expect(ROLE_LABEL[ContactPhoneRole.Accounts]).toBe('Accounts');
    expect(Object.keys(ROLE_LABEL)).toHaveLength(5);
  });
});
