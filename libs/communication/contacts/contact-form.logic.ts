import { DecisionRole } from '@autoreach/api/contacts';
import type { CreateUpdateContactDto } from '@autoreach/api/contacts/models';
import { DECISION_ROLES } from '@autoreach/core/util/decision-roles';
import { phoneProblem } from '@autoreach/core/util/phone-countries';
import { toE164Digits } from '@autoreach/core/util/phone-digits';

export interface ContactDraft {
  waId: string;
  displayName: string;
  designation: string;
  companyName: string;
  accountId: string;
  email: string;
  website: string;
  city: string;
  state: string;
  role: DecisionRole;
}

export const BLANK_CONTACT_DRAFT: ContactDraft = {
  waId: '',
  displayName: '',
  designation: '',
  companyName: '',
  accountId: '',
  email: '',
  website: '',
  city: '',
  state: '',
  role: DecisionRole.Maintenance,
};

export { DECISION_ROLES } from '@autoreach/core/util/decision-roles';

export function cleanWhatsAppNumber(raw: string): string {
  return (raw || '').replace(/[^\d]/g, '');
}

/** A number as imported or scanned, with its country code: a bare 10-digit number is an Indian one. */
export function withCountryCode(raw: string): string {
  return toE164Digits(cleanWhatsAppNumber(raw));
}

export function validateContactDraft(draft: ContactDraft): string | null {
  const wa = cleanWhatsAppNumber(draft.waId);
  // A contact is known by a phone number or by an email address; one of the two is needed.
  if (!wa && !draft.email?.trim()) {
    return 'Enter a phone number or an email address.';
  }
  // The number has the length its country allows: the country is the one the code names.
  const problem = wa ? phoneProblem(wa) : null;
  if (problem) return problem;
  if (draft.displayName && draft.displayName.trim().length > 128) {
    return 'Name cannot exceed 128 characters.';
  }
  if (draft.email && draft.email.trim()) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(draft.email.trim())) {
      return 'Please enter a valid email address.';
    }
  }
  if (draft.website && draft.website.trim().length > 256) {
    return 'Website URL cannot exceed 256 characters.';
  }
  return null;
}

export function syncAccountToDraft(
  draft: ContactDraft,
  account:
    { id: string; name: string; city?: string | null; state?: string | null } | null | undefined,
): ContactDraft {
  if (!account) {
    return { ...draft, accountId: '' };
  }
  return {
    ...draft,
    accountId: account.id,
    companyName: account.name,
    city: draft.city || account.city || '',
    state: draft.state || account.state || '',
  };
}

export function buildContactPayload(
  draft: ContactDraft,
  storedFields?: {
    languageCode?: string;
    ownerUserId?: string | null;
    tags?: readonly string[];
  },
  customAttributes: Record<string, string> = {},
): CreateUpdateContactDto {
  const waId = cleanWhatsAppNumber(draft.waId);
  // Attributes are merged on the server, so a cleared website is sent as "" — which removes it —
  // rather than left out, which would keep the old address.
  const attributes: Record<string, string> = {
    ...customAttributes,
    website: draft.website.trim(),
  };

  return {
    waId: waId || undefined,
    displayName: draft.displayName.trim() || undefined,
    companyName: draft.companyName.trim() || undefined,
    accountId: draft.accountId || null,
    designation: draft.designation.trim() || undefined,
    emailAddress: draft.email.trim() || null,
    city: draft.city.trim() || undefined,
    state: draft.state.trim() || undefined,
    role: draft.role,
    languageCode: storedFields?.languageCode || 'en',
    ownerUserId: storedFields?.ownerUserId ?? null,
    tags: [...(storedFields?.tags ?? [])],
    attributes,
  };
}
