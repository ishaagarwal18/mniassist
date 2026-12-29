import { NavItem } from './nav.model';

/** A thing the palette can open: a page of the menu, or a quick "create" action. */
export interface PaletteEntry {
  readonly id: string;
  readonly label: string;
  /** The menu group it belongs to (shown small, and matched when typing). */
  readonly heading: string;
  readonly route: string;
  readonly icon: NavItem['icon'];
  readonly kind: 'page' | 'create';
  /** Extra words that find it ("invoice" finds "Sales invoices"; "po" finds a purchase order). */
  readonly keywords?: string;
  /** One line on what it is, shown under the name in the mega menu. */
  readonly description?: string;
}

/** A "create" action. It shows only for someone who may open `requires`, a menu page, so it shares that page's guards. */
export interface QuickAction {
  readonly label: string;
  readonly route: string;
  readonly icon: NavItem['icon'];
  readonly requires: string;
  readonly keywords?: string;
  readonly description?: string;
}

export const QUICK_ACTIONS: readonly QuickAction[] = [
  {
    label: 'New enquiry',
    route: '/enquiries/new',
    description: 'Log a new lead',
    icon: 'enquiry',
    requires: '/enquiries',
  },
  {
    label: 'New quotation',
    route: '/quotations/new',
    description: 'Price a job for a customer',
    icon: 'quotation',
    requires: '/quotations',
    keywords: 'quote',
  },
  {
    label: 'New sales order',
    route: '/sales/orders/new',
    description: 'Record a confirmed order',
    icon: 'sales-orders',
    requires: '/sales/orders',
    keywords: 'so',
  },
  {
    label: 'New sales invoice',
    route: '/sales/invoices/new',
    description: 'Bill a customer',
    icon: 'sales-invoices',
    requires: '/sales/invoices',
    keywords: 'bill',
  },
  {
    label: 'New purchase order',
    route: '/purchasing/orders/new',
    description: 'Order from a supplier',
    icon: 'document',
    requires: '/purchasing/requisitions',
    keywords: 'po buy',
  },
  {
    label: 'New contact',
    route: '/contacts/new',
    description: 'Add a person',
    icon: 'contacts',
    requires: '/contacts',
    keywords: 'customer person',
  },
  {
    label: 'New account',
    route: '/contacts/accounts/new',
    description: 'Add a company',
    icon: 'accounts',
    requires: '/contacts/accounts',
    keywords: 'company customer plant',
  },
  {
    label: 'New campaign',
    route: '/campaigns/new',
    description: 'Message many contacts at once',
    icon: 'campaign',
    requires: '/campaigns',
    keywords: 'broadcast',
  },
  {
    label: 'New project',
    route: '/projects/new',
    description: 'Start a larger job',
    icon: 'projects',
    requires: '/projects',
  },
];

/** What the person typed, as lower-case words; empty for a blank box. */
export function queryTerms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * How well an entry matches, 0 for no match. Every word typed must appear somewhere in the label, the group, the keywords
 * or the route (the English text and the shown language both count). A label that starts with the words, or has a word that
 * does, ranks above one that only contains them.
 */
export function scoreEntry(
  entry: PaletteEntry,
  terms: readonly string[],
  translate: (text: string) => string = (t) => t,
): number {
  if (terms.length === 0) return 1;
  const label = `${entry.label} ${translate(entry.label)}`.toLowerCase();
  const heading = `${entry.heading} ${translate(entry.heading)}`.toLowerCase();
  const rest = `${entry.keywords ?? ''} ${entry.route}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (label.startsWith(term)) score += 100;
    else if (label.split(/[\s/&()-]+/).some((w) => w.startsWith(term))) score += 60;
    else if (label.includes(term)) score += 30;
    else if (heading.includes(term)) score += 12;
    else if (rest.includes(term)) score += 6;
    else return 0;
  }
  // A "create" action beats the page of the same name when the person typed "new".
  if (entry.kind === 'create' && terms.includes('new')) score += 40;
  return score - Math.min(entry.label.length, 40) / 100;
}

/** Entries that match, best first; with nothing typed, every entry in the order given. */
export function rankEntries(
  entries: readonly PaletteEntry[],
  query: string,
  translate?: (text: string) => string,
  recent: readonly string[] = [],
): PaletteEntry[] {
  const terms = queryTerms(query);
  if (terms.length === 0) return [...entries];
  return entries
    .map((entry, index) => {
      const base = scoreEntry(entry, terms, translate);
      const bonus = base > 0 && recent.includes(entry.route) ? 15 : 0;
      return { entry, index, score: base > 0 ? base + bonus : 0 };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((r) => r.entry);
}

// ---------------------------------------------------------------- recents

export const MAX_RECENTS = 8;

/** The route to the front of the list, once, newest first, capped. */
export function pushRecent(
  list: readonly string[],
  route: string,
  max: number = MAX_RECENTS,
): string[] {
  return [route, ...list.filter((r) => r !== route)].slice(0, max);
}

/** The menu item a path belongs to: the longest item route the path is, or sits under. */
export function itemForPath(items: readonly NavItem[], path: string): NavItem | null {
  const clean = path.split(/[?#;]/)[0];
  let best: NavItem | null = null;
  for (const item of items) {
    const route = item.route;
    if (
      (clean === route || clean.startsWith(route + '/')) &&
      route.length > (best?.route.length ?? -1)
    ) {
      best = item;
    }
  }
  return best;
}

export function recentsKey(userId: string | null): string {
  return `ar.recents.${userId ?? 'me'}`;
}

export function parseRecents(raw: string | null): string[] {
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list
          .filter((r): r is string => typeof r === 'string' && r.startsWith('/'))
          .slice(0, MAX_RECENTS)
      : [];
  } catch {
    return [];
  }
}

/** Pages not worth listing as "recent": the landing page and the notification list are one click away anyway. */
export const NOT_RECENT: readonly string[] = ['/home', '/getting-started', '/notifications'];
