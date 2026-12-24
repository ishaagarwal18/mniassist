import { describe, expect, it } from 'vitest';
import {
  accountInitialMapping,
  accountValuesFromAiCard,
  accountValuesFromMapping,
  addressOnCard,
  contactNote,
  gstinOnCard,
  pincodeOnCard,
} from './account-card';
import type { CardFields } from './card-text';

const fields: CardFields = {
  phones: ['919823012345'],
  name: 'Asha Rao',
  designation: 'Purchase Manager',
  company: 'Kalyani Forge Pvt Ltd',
  email: 'asha@kalyaniforge.test',
  website: 'www.kalyaniforge.test',
  city: 'Pune',
  state: 'Maharashtra',
};

const lines = [
  'Kalyani Forge Pvt Ltd',
  'Asha Rao',
  'Purchase Manager',
  'Plot 12, MIDC Industrial Estate, Bhosari',
  'Pune 411 026, Maharashtra',
  'Mob: +91 98230 12345',
  'asha@kalyaniforge.test',
  'www.kalyaniforge.test',
  'GSTIN 27AABCK1928F1Z8',
];

describe('visiting card into an account', () => {
  it('finds a valid GSTIN, however OCR spaced it, and ignores a wrong one', () => {
    expect(gstinOnCard(lines)).toBe('27AABCK1928F1Z8');
    expect(gstinOnCard(['GSTIN: 27 AABCK 1928 F1Z8'])).toBe('27AABCK1928F1Z8');
    // Not the shape of a GSTIN (the 14th character is always Z).
    expect(gstinOnCard(['GSTIN 27AABCK1928F1X8'])).toBe('');
    expect(gstinOnCard(['no tax number here'])).toBe('');
  });

  it('finds the PIN code, but never in a phone number', () => {
    expect(pincodeOnCard(lines)).toBe('411026');
    expect(pincodeOnCard(['Mob: +91 98230 12345'])).toBe('');
    expect(pincodeOnCard(['Tel 020 2712 3456, 411026'])).toBe('');
  });

  it('keeps the address lines, without the PIN, the company, the person, and the contact details', () => {
    expect(addressOnCard(lines, fields)).toBe(
      'Plot 12, MIDC Industrial Estate, Bhosari, Pune, Maharashtra',
    );
  });

  it('keeps the person in a note, with the numbers marked international', () => {
    expect(contactNote(fields)).toBe(
      'From the card: Asha Rao, Purchase Manager, +919823012345, asha@kalyaniforge.test',
    );
    expect(contactNote({ ...fields, name: '', designation: '', phones: [], email: '' })).toBe('');
  });

  it('starts the review with the company, address, PIN, GSTIN, website and the person in notes', () => {
    expect(accountInitialMapping(fields, lines)).toEqual({
      name: 'Kalyani Forge Pvt Ltd',
      address: 'Plot 12, MIDC Industrial Estate, Bhosari, Pune, Maharashtra',
      city: 'Pune',
      state: 'Maharashtra',
      billingPincode: '411026',
      gstin: '27AABCK1928F1Z8',
      website: 'www.kalyaniforge.test',
      notes: 'From the card: Asha Rao, Purchase Manager, +919823012345, asha@kalyaniforge.test',
    });
  });

  describe('the reviewed values', () => {
    it('returns only what was filled in, tidied', () => {
      const values = accountValuesFromMapping(
        {
          name: ' Kalyani Forge ',
          address: '',
          gstin: '27 aabck1928f1z8',
          billingPincode: '411 026x',
          city: '',
          notes: '',
        },
        '',
      );
      expect(values).toEqual({
        name: 'Kalyani Forge',
        gstin: '27AABCK1928F1Z8',
        billingPincode: '411026',
      });
    });

    it('adds the note after the notes already there, and not twice', () => {
      const note = 'From the card: Asha Rao';
      expect(accountValuesFromMapping({ notes: note }, 'Key account.').notes).toBe(
        `Key account.\n${note}`,
      );
      expect(accountValuesFromMapping({ notes: note }, '').notes).toBe(note);
      expect(accountValuesFromMapping({ notes: note }, `Key account.\n${note}`).notes).toBe(
        `Key account.\n${note}`,
      );
    });
  });

  it("maps the AI reader's card, taking the PIN out of its address", () => {
    const values = accountValuesFromAiCard(
      {
        company: 'Kalyani Forge Pvt Ltd',
        name: 'Asha Rao',
        phones: ['919823012345'],
        address: 'Plot 12, MIDC, Bhosari, Pune 411 026',
        city: 'Pune',
        state: 'Maharashtra',
        website: 'www.kalyaniforge.test',
      },
      '',
    );
    expect(values.name).toBe('Kalyani Forge Pvt Ltd');
    expect(values.address).toBe('Plot 12, MIDC, Bhosari, Pune');
    expect(values.billingPincode).toBe('411026');
    expect(values.notes).toBe('From the card: Asha Rao, +919823012345');
  });
});
