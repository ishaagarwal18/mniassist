import { describe, expect, it } from 'vitest';
import { DecisionRole } from '@autoreach/api/contacts';
import {
  BLANK_CONTACT_DRAFT,
  ContactDraft,
  buildContactPayload,
  cleanWhatsAppNumber,
  withCountryCode,
  syncAccountToDraft,
  validateContactDraft,
} from './contact-form.logic';

describe('contact-form.logic', () => {
  describe('cleanWhatsAppNumber', () => {
    it('strips spaces, dashes, parentheses and plus signs', () => {
      expect(cleanWhatsAppNumber('+91 98210-12345')).toBe('919821012345');
      expect(cleanWhatsAppNumber('(020) 2543-9876')).toBe('02025439876');
    });

    it('handles empty or nullish strings safely', () => {
      expect(cleanWhatsAppNumber('')).toBe('');
      expect(cleanWhatsAppNumber(null as unknown as string)).toBe('');
    });
  });

  describe('validateContactDraft', () => {
    it('fails when there is neither a phone number nor an email address', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, waId: '' };
      expect(validateContactDraft(draft)).toContain('phone number or an email address');
    });

    it('accepts an email address alone', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, waId: '', email: 'buyer@plant.test' };
      expect(validateContactDraft(draft)).toBeNull();
    });

    it('fails when the number is shorter than its country allows', () => {
      // 91 is India, which has 10 digits after the code.
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, waId: '91982101234' };
      expect(validateContactDraft(draft)).toBe('A number in India has 10 digits. This one has 9.');
    });

    it('fails when the number is longer than its country allows', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, waId: '9198210123456' };
      expect(validateContactDraft(draft)).toBe('A number in India has 10 digits. This one has 11.');
    });

    it('checks the length for the country the code names, not just for India', () => {
      const uae = (waId: string) => validateContactDraft({ ...BLANK_CONTACT_DRAFT, waId });
      expect(uae('971501234567')).toBeNull(); // 9 digits
      expect(uae('97150123456')).toBeNull(); // 8 digits
      expect(uae('97150123456789')).toContain('8 or 9 digits');
    });

    it('does not take a short number under another country for an Indian one', () => {
      // 971 + 7 digits is a UAE number a digit short; 1 + 9 digits is a US one: neither is a bare Indian number.
      expect(validateContactDraft({ ...BLANK_CONTACT_DRAFT, waId: '9715012345' })).toContain(
        'United Arab Emirates',
      );
      expect(validateContactDraft({ ...BLANK_CONTACT_DRAFT, waId: '1415555012' })).toContain(
        'United States',
      );
    });

    it('gives an imported bare 10-digit number the Indian code', () => {
      expect(withCountryCode('98210 12345')).toBe('919821012345');
      expect(withCountryCode('+971 50 123 4567')).toBe('971501234567');
    });

    it('fails when the number is not under any country code', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, waId: '0123456789012' };
      expect(validateContactDraft(draft)).toBe('Choose the country, then enter the number.');
    });

    it('fails when email format is invalid', () => {
      const draft: ContactDraft = {
        ...BLANK_CONTACT_DRAFT,
        waId: '919821012345',
        email: 'invalid-email',
      };
      expect(validateContactDraft(draft)).toContain('valid email address');
    });

    it('fails when name exceeds 128 characters', () => {
      const draft: ContactDraft = {
        ...BLANK_CONTACT_DRAFT,
        waId: '919821012345',
        displayName: 'A'.repeat(129),
      };
      expect(validateContactDraft(draft)).toContain('cannot exceed 128 characters');
    });

    it('passes on a valid complete draft', () => {
      const draft: ContactDraft = {
        ...BLANK_CONTACT_DRAFT,
        waId: '919821012345',
        displayName: 'Vikram Joshi',
        email: 'vikram@example.com',
        designation: 'VP Engineering',
        companyName: 'Bajaj Heavy Works',
        city: 'Pune',
        state: 'Maharashtra',
      };
      expect(validateContactDraft(draft)).toBeNull();
    });

    it('passes when optional fields like email and name are empty', () => {
      const draft: ContactDraft = {
        ...BLANK_CONTACT_DRAFT,
        waId: '+91 98210 12345',
      };
      expect(validateContactDraft(draft)).toBeNull();
    });
  });

  describe('syncAccountToDraft', () => {
    it('populates company name, city, and state from selected account', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT };
      const account = {
        id: 'acc-1',
        name: 'Bharat Forge Ltd.',
        city: 'Pune',
        state: 'Maharashtra',
      };

      const result = syncAccountToDraft(draft, account);
      expect(result.accountId).toBe('acc-1');
      expect(result.companyName).toBe('Bharat Forge Ltd.');
      expect(result.city).toBe('Pune');
      expect(result.state).toBe('Maharashtra');
    });

    it('preserves existing city and state if already filled in draft', () => {
      const draft: ContactDraft = {
        ...BLANK_CONTACT_DRAFT,
        city: 'Nashik',
        state: 'Maharashtra',
      };
      const account = {
        id: 'acc-2',
        name: 'Mahindra CIE',
        city: 'Pune',
        state: 'Maharashtra',
      };

      const result = syncAccountToDraft(draft, account);
      expect(result.city).toBe('Nashik');
      expect(result.companyName).toBe('Mahindra CIE');
    });

    it('clears accountId if account is null', () => {
      const draft: ContactDraft = { ...BLANK_CONTACT_DRAFT, accountId: 'acc-1' };
      const result = syncAccountToDraft(draft, null);
      expect(result.accountId).toBe('');
    });
  });

  describe('buildContactPayload', () => {
    it('builds a clean CreateUpdateContactDto payload', () => {
      const draft: ContactDraft = {
        waId: '+91 98210 12345',
        displayName: 'Neha Sharma',
        designation: 'Procurement Manager',
        companyName: 'Tata Motors',
        accountId: 'acc-tata',
        email: 'neha@tatamotors.com',
        website: 'https://tatamotors.com',
        city: 'Pune',
        state: 'Maharashtra',
        role: DecisionRole.Purchase,
      };

      const payload = buildContactPayload(draft, {
        languageCode: 'hi',
        ownerUserId: 'u-123',
        tags: ['vip', 'plant-visit'],
      });

      expect(payload.waId).toBe('919821012345');
      expect(payload.displayName).toBe('Neha Sharma');
      expect(payload.companyName).toBe('Tata Motors');
      expect(payload.accountId).toBe('acc-tata');
      expect(payload.emailAddress).toBe('neha@tatamotors.com');
      expect(payload.role).toBe(DecisionRole.Purchase);
      expect(payload.attributes?.['website']).toBe('https://tatamotors.com');
      expect(payload.languageCode).toBe('hi');
      expect(payload.ownerUserId).toBe('u-123');
      expect(payload.tags).toEqual(['vip', 'plant-visit']);
    });

    it('sends a cleared website as empty so the saved one is removed, with the custom fields', () => {
      const draft: ContactDraft = {
        waId: '919821012345',
        displayName: 'Neha',
        designation: '',
        companyName: '',
        accountId: '',
        email: '',
        website: '  ',
        city: '',
        state: '',
        role: DecisionRole.Purchase,
      };
      const payload = buildContactPayload(draft, undefined, { plant_site: 'Chakan' });
      expect(payload.attributes).toEqual({ plant_site: 'Chakan', website: '' });
    });
  });
});
