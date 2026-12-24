import { describe, expect, it } from 'vitest';

import { checkTicketAnswers } from './ticket-portal-logic';

const good = { name: 'Asha Rao', phone: '9812345678', subject: 'Motor overheating', consent: true };

describe('checkTicketAnswers', () => {
  it('finds nothing wrong with a complete answer', () => {
    expect(checkTicketAnswers(good)).toEqual({});
  });

  it('names each blank required field', () => {
    const errors = checkTicketAnswers({ name: '', phone: '  ', subject: '', consent: true });
    expect(Object.keys(errors)).toEqual(['name', 'phone', 'subject']);
  });

  it('requires the consent tick separately from the text fields', () => {
    const errors = checkTicketAnswers({ ...good, consent: false });
    expect(Object.keys(errors)).toEqual(['consent']);
  });

  it('checks the phone number for the length its country allows', () => {
    const check = (phone: string) => checkTicketAnswers({ ...good, phone })['phone'];
    expect(check('+919812345678')).toBeUndefined();
    expect(check('9812345678')).toBeUndefined(); // a bare number is an Indian one
    expect(check('+97150123456')).toBeUndefined();
    expect(check('+91981234567')).toBe('A number in India has 10 digits. This one has 9.');
    expect(check('')).toBe('Enter your phone number.');
  });
});
