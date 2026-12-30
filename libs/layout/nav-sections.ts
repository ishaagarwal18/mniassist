import { IconName } from '@autoreach/ui/icon';
import { NAV, NavGroup } from './nav.model';

/**
 * The sidebar and the breadcrumb show the menu in nine workflow sections plus Settings and Platform.
 * A section only gathers the existing groups of {@link NAV}: group headings stay as they are, so
 * saved work areas, translations and permissions are untouched, and every one of the 144 items
 * belongs to exactly one section.
 */
export type SectionTone = 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'teal' | 'info' | 'ai';

export interface NavSection {
  /** The name shown in the sidebar and the breadcrumb (also the translation key). */
  readonly title: string;
  readonly icon: IconName;
  /** The NAV headings gathered here, in menu order. */
  readonly headings: readonly string[];
  /** Pinned under the workflows, apart from them. */
  readonly bottom?: boolean;
  /** One line on what the section holds, and the colour of its icons in the mega menu. */
  readonly blurb: string;
  readonly tone: SectionTone;
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    title: 'Customers',
    icon: 'customer-360',
    headings: ['Customers'],
    blurb: 'Accounts, contacts & the 360 view',
    tone: 'blue',
  },
  {
    title: 'Sales',
    icon: 'enquiry',
    headings: ['Sales', 'Orders & invoices'],
    blurb: 'Pipeline, orders & invoices',
    tone: 'green',
  },
  {
    title: 'Supply & production',
    icon: 'stock',
    headings: ['Purchasing', 'Stock', 'Manufacturing'],
    blurb: 'Purchasing, stock & production',
    tone: 'amber',
  },
  {
    title: 'Service',
    icon: 'helpdesk',
    headings: ['Service'],
    blurb: 'Tickets, field work & machines',
    tone: 'ai',
  },
  {
    title: 'Outreach',
    icon: 'campaign',
    headings: ['Phone & calls', 'Marketing'],
    blurb: 'Calls, campaigns & automation',
    tone: 'red',
  },
  {
    title: 'Products & documents',
    icon: 'products',
    headings: ['Products & documents'],
    blurb: 'Catalogue, price lists & files',
    tone: 'violet',
  },
  {
    title: 'Finance',
    icon: 'chart-of-accounts',
    headings: ['Finance'],
    blurb: 'Ledger, GST & statements',
    tone: 'info',
  },
  {
    title: 'Partners & OEM',
    icon: 'deal-registrations',
    headings: ['OEM pricing', 'Partners'],
    blurb: 'OEM pricing, dealers & resellers',
    tone: 'violet',
  },
  {
    title: 'Reports',
    icon: 'all-reports',
    headings: ['Reports'],
    blurb: 'Analytics & dashboards',
    tone: 'blue',
  },
  {
    title: 'Settings',
    icon: 'settings-menu',
    headings: ['Channels', 'Administration', 'Billing'],
    bottom: true,
    blurb: 'Admin, channels & billing',
    tone: 'blue',
  },
  {
    title: 'Platform',
    icon: 'platform-console',
    headings: ['Platform'],
    bottom: true,
    blurb: 'Host administration',
    tone: 'violet',
  },
];

/** The Work block (Home, Tasks…) is not a section; the mega menu gives it this card. */
export const WORK_CARD = {
  title: 'Work',
  blurb: 'Your day: tasks, meetings, inbox',
  tone: 'info' as SectionTone,
};

/** The section holding a NAV group heading, or null for the heading-less top group. */
export function sectionOfHeading(heading: string | null | undefined): NavSection | null {
  if (!heading) return null;
  const wanted = heading.toLowerCase();
  return (
    NAV_SECTIONS.find(
      (s) => s.title.toLowerCase() === wanted || s.headings.some((h) => h.toLowerCase() === wanted),
    ) ?? null
  );
}

/** The name a person sees for a group: its section, or the group's own heading when it has none. */
export function sectionTitle(heading: string): string {
  return sectionOfHeading(heading)?.title ?? heading;
}

/** NAV with the groups of each section merged into one group headed by the section title. */
export function groupBySection(groups: readonly NavGroup[] = NAV): readonly NavGroup[] {
  const out: NavGroup[] = [];
  const merged = new Map<string, NavGroup>();
  for (const group of groups) {
    const section = sectionOfHeading(group.heading);
    if (!section) {
      out.push(group);
      continue;
    }
    const seen = merged.get(section.title);
    if (seen) {
      merged.set(section.title, { heading: section.title, items: [...seen.items, ...group.items] });
      out[out.indexOf(seen)] = merged.get(section.title)!;
    } else {
      const first: NavGroup = { heading: section.title, items: group.items };
      merged.set(section.title, first);
      out.push(first);
    }
  }
  return out;
}
