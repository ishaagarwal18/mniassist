import { DecisionRole } from '@autoreach/api/contacts';
import type { CreateUpdateContactDto } from '@autoreach/api/contacts/models';
import { DECISION_ROLES } from '@autoreach/core/util/decision-roles';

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

export function validateContactDraft(draft: ContactDraft): string | null {
  const wa = cleanWhatsAppNumber(draft.waId);
  // A contact is known by a phone number or by an email address; one of the two is needed.
  if (!wa && !draft.email?.trim()) {
    return 'Enter a phone number or an email address.';
  }
  if (wa && wa.length < 10) {
    return 'Enter the WhatsApp number in international format, e.g. 919821012345 (at least 10 digits).';
  }
  if (wa.length > 15) {
    return 'WhatsApp number cannot exceed 15 digits.';
  }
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
