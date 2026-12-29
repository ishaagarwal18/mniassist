import { mapEnumToOptions } from '@abp/ng.core';

/** Who a plan is made for; each edition has its own sign-up, pricing page and menu. */
export enum PlanEdition {
  General = 0,
  WhatsAppApi = 1,
  Crm = 2,
  Reseller = 3,
  Distributor = 4,
  Oem = 5,
}

export const planEditionOptions = mapEnumToOptions(PlanEdition);

/** What each edition is called to a customer, and the address its sign-up and pricing live under. */
export const EDITIONS: Record<
  Exclude<PlanEdition, PlanEdition.General>,
  { slug: string; name: string; tagline: string }
> = {
  [PlanEdition.WhatsAppApi]: {
    slug: 'whatsapp-api',
    name: 'WhatsApp API',
    tagline: 'The WhatsApp Business API on its own.',
  },
  [PlanEdition.Crm]: {
    slug: 'crm',
    name: 'CRM',
    tagline: 'Contacts, enquiries, quotations and campaigns.',
  },
  [PlanEdition.Reseller]: {
    slug: 'reseller',
    name: 'Reseller',
    tagline: 'Sell MNI Assist under your own brand.',
  },
  [PlanEdition.Distributor]: {
    slug: 'distributor',
    name: 'Distributor',
    tagline: 'Quote, supply and service the machines you sell.',
  },
  [PlanEdition.Oem]: {
    slug: 'oem',
    name: 'OEM manufacturer',
    tagline: 'Run your dealer network and follow every machine you ship.',
  },
};

export function editionFromSlug(slug: string | null | undefined): PlanEdition | null {
  const hit = Object.entries(EDITIONS).find(([, e]) => e.slug === slug);
  return hit ? (Number(hit[0]) as PlanEdition) : null;
}
