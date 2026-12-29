import { IconName } from '@autoreach/ui/icon';
import { NAV, NavGroup } from './nav.model';

/**
 * The sidebar and the breadcrumb show the menu in nine workflow sections plus Settings and Platform.
 * A section only gathers the existing groups of {@link NAV}: group headings stay as they are, so
 * saved work areas, translations and permissions are untouched, and every one of the 144 items
 * belongs to exactly one section.
 */
export interface NavSection {
  /** The name shown in the sidebar and the breadcrumb (also the translation key). */
  readonly title: string;
  readonly icon: IconName;
  /** The NAV headings gathered here, in menu order. */
  readonly headings: readonly string[];
  /** Pinned under the workflows, apart from them. */
  readonly bottom?: boolean;
}

export const NAV_SECTIONS: readonly NavSection[] = [
  { title: 'Customers', icon: 'customer-360', headings: ['Customers'] },
  { title: 'Sales', icon: 'enquiry', headings: ['Sales', 'Orders & invoices'] },
  {
    title: 'Supply & production',
    icon: 'stock',
    headings: ['Purchasing', 'Stock', 'Manufacturing'],
  },
  { title: 'Service', icon: 'helpdesk', headings: ['Service'] },
  { title: 'Outreach', icon: 'campaign', headings: ['Phone & calls', 'Marketing'] },
  { title: 'Products & documents', icon: 'products', headings: ['Products & documents'] },
  { title: 'Finance', icon: 'chart-of-accounts', headings: ['Finance'] },
  { title: 'Partners & OEM', icon: 'deal-registrations', headings: ['OEM pricing', 'Partners'] },
  { title: 'Reports', icon: 'all-reports', headings: ['Reports'] },
  {
    title: 'Settings',
    icon: 'settings-menu',
    headings: ['Channels', 'Administration', 'Billing'],
    bottom: true,
  },
  { title: 'Platform', icon: 'platform-console', headings: ['Platform'], bottom: true },
];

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
