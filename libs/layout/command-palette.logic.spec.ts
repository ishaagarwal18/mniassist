import { describe, expect, it } from 'vitest';
import { NAV } from './nav.model';
import {
  MAX_RECENTS,
  PaletteEntry,
  QUICK_ACTIONS,
  itemForPath,
  parseRecents,
  pushRecent,
  queryTerms,
  rankEntries,
  scoreEntry,
} from './command-palette.logic';

const page = (
  label: string,
  route: string,
  heading = 'Sales',
  keywords?: string,
): PaletteEntry => ({
  id: route,
  label,
  heading,
  route,
  icon: 'document',
  kind: 'page',
  keywords,
});

const entries = [
  page('Sales invoices', '/sales/invoices', 'Orders & invoices'),
  page('Sales orders', '/sales/orders', 'Orders & invoices'),
  page('Quotations', '/quotations'),
  page('Contacts', '/contacts', 'Customers'),
  page('Debit notes', '/purchasing/debit-notes', 'Purchasing', 'return'),
];

describe('command palette ranking', () => {
  it('splits what was typed into lower-case words', () => {
    expect(queryTerms('  Sales  INV ')).toEqual(['sales', 'inv']);
    expect(queryTerms('   ')).toEqual([]);
  });

  it('shows every entry, in order, for a blank box', () => {
    expect(rankEntries(entries, '').map((e) => e.route)).toEqual(entries.map((e) => e.route));
  });

  it('needs every word to match somewhere', () => {
    // "inv" is in the label of one and only in the group name ("Orders & invoices") of the other: both match, the label first.
    expect(rankEntries(entries, 'sales inv').map((e) => e.label)).toEqual([
      'Sales invoices',
      'Sales orders',
    ]);
    expect(rankEntries(entries, 'sales cont')).toEqual([]);
    expect(rankEntries(entries, 'zzz')).toEqual([]);
  });

  it('puts a label that starts with the word above one that only contains it', () => {
    const list = [page('Stock planning', '/stock/planning'), page('Planning board', '/plan')];
    expect(rankEntries(list, 'plan').map((e) => e.label)).toEqual([
      'Planning board',
      'Stock planning',
    ]);
  });

  it('matches the group heading, the keywords and the shown language', () => {
    expect(rankEntries(entries, 'customers').map((e) => e.label)).toEqual(['Contacts']);
    expect(rankEntries(entries, 'return').map((e) => e.label)).toEqual(['Debit notes']);
    const hindi = (t: string) => (t === 'Contacts' ? 'संपर्क' : t);
    expect(rankEntries(entries, 'संपर्क', hindi).map((e) => e.label)).toEqual(['Contacts']);
  });

  it('lifts a recently opened page among equal matches', () => {
    const list = [page('Sales orders', '/sales/orders'), page('Sales invoices', '/sales/invoices')];
    expect(rankEntries(list, 'sales').map((e) => e.route)).toEqual([
      '/sales/orders',
      '/sales/invoices',
    ]);
    expect(rankEntries(list, 'sales', undefined, ['/sales/invoices']).map((e) => e.route)).toEqual([
      '/sales/invoices',
      '/sales/orders',
    ]);
  });

  it('puts "New quotation" above the Quotations page when "new" is typed', () => {
    const list: PaletteEntry[] = [
      page('Quotations', '/quotations'),
      {
        id: 'c',
        label: 'New quotation',
        heading: 'Create',
        route: '/quotations/new',
        icon: 'quotation',
        kind: 'create',
      },
    ];
    expect(rankEntries(list, 'new quot')[0].label).toBe('New quotation');
    expect(scoreEntry(list[0], ['new', 'quot'])).toBe(0);
  });
});

describe('recents', () => {
  it('puts the newest first, once, and keeps a short list', () => {
    expect(pushRecent(['/a', '/b'], '/b')).toEqual(['/b', '/a']);
    const long = Array.from({ length: 20 }, (_, i) => `/p${i}`);
    expect(pushRecent(long, '/new')).toHaveLength(MAX_RECENTS);
    expect(pushRecent(long, '/new')[0]).toBe('/new');
  });

  it('reads a saved list defensively', () => {
    expect(parseRecents(null)).toEqual([]);
    expect(parseRecents('not json')).toEqual([]);
    expect(parseRecents('{"a":1}')).toEqual([]);
    expect(parseRecents('["/a", 3, "b", "/c"]')).toEqual(['/a', '/c']);
  });

  it('finds the menu item a page sits under, longest route first', () => {
    const items = NAV.flatMap((g) => g.items);
    expect(itemForPath(items, '/contacts/accounts/123/edit')?.route).toBe('/contacts/accounts');
    expect(itemForPath(items, '/contacts/55')?.route).toBe('/contacts');
    expect(itemForPath(items, '/sales/orders?x=1')?.route).toBe('/sales/orders');
    expect(itemForPath(items, '/nowhere')).toBeNull();
  });
});

describe('quick actions', () => {
  it('each one is guarded by a page that exists in the menu', () => {
    const routes = new Set(NAV.flatMap((g) => g.items).map((i) => i.route));
    for (const action of QUICK_ACTIONS) {
      expect(routes.has(action.requires), action.label).toBe(true);
    }
  });
});
