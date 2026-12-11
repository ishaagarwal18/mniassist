import { describe, expect, it } from 'vitest';
import { cardChoices, initialMapping } from './card-review';
import { CardFields } from './card-text';

const FIELDS: CardFields = {
  phones: ['919823012345', '2027123456'],
  name: 'Rajesh Kumar',
  designation: 'Sales Manager',
  company: 'Deccan Motion Controls Pvt. Ltd',
  email: 'rajesh@deccanmotion.in',
  website: 'www.deccanmotion.in',
  city: 'Pune',
  state: 'Maharashtra',
};

describe('card review', () => {
  it('starts each contact field with the reader’s guess', () => {
    expect(initialMapping(FIELDS)).toEqual({
      waId: '919823012345',
      displayName: 'Rajesh Kumar',
      designation: 'Sales Manager',
      companyName: 'Deccan Motion Controls Pvt. Ltd',
      email: 'rajesh@deccanmotion.in',
      website: 'www.deccanmotion.in',
      city: 'Pune',
      state: 'Maharashtra',
    });
  });

  it('leaves a field empty when nothing was recognised for it', () => {
    const none: CardFields = { ...FIELDS, phones: [], name: '', email: '' };
    const m = initialMapping(none);
    expect(m.waId).toBe('');
    expect(m.displayName).toBe('');
    expect(m.email).toBe('');
  });

  it('offers the recognised pieces first, then every line, without repeats', () => {
    const choices = cardChoices(FIELDS, ['RAJESH KUMAR', 'www.deccanmotion.in', 'Pune - 410501']);
    expect(choices.slice(0, 4)).toEqual([
      '919823012345',
      '2027123456',
      'rajesh@deccanmotion.in',
      'www.deccanmotion.in',
    ]);
    expect(choices).toContain('RAJESH KUMAR');
    expect(choices.filter((c) => c === 'www.deccanmotion.in')).toHaveLength(1);
  });

  it('offers nothing blank to pick', () => {
    expect(cardChoices({ ...FIELDS, phones: [], email: '', website: '' }, [])).toEqual([]);
  });
});
