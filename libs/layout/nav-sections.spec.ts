import { describe, expect, it } from 'vitest';
import { NAV } from './nav.model';
import { NAV_SECTIONS, groupBySection, sectionOfHeading, sectionTitle } from './nav-sections';

describe('nav sections', () => {
  it('gathers every headed group into exactly one section', () => {
    const headings = NAV.map((g) => g.heading).filter((h): h is string => !!h);
    for (const h of headings) expect(sectionOfHeading(h), h).not.toBeNull();
    const listed = NAV_SECTIONS.flatMap((s) => s.headings);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...headings].sort());
  });

  it('keeps all items: the merged menu has as many pages as NAV, none twice', () => {
    const merged = groupBySection(NAV).flatMap((g) => g.items.map((i) => i.route));
    const original = NAV.flatMap((g) => g.items.map((i) => i.route));
    expect(merged.length).toBe(original.length);
    expect([...merged].sort()).toEqual([...original].sort());
  });

  it('shows nine workflow sections, then Settings and Platform', () => {
    expect(NAV_SECTIONS.filter((s) => !s.bottom)).toHaveLength(9);
    expect(NAV_SECTIONS.filter((s) => s.bottom).map((s) => s.title)).toEqual([
      'Settings',
      'Platform',
    ]);
  });

  it('names a group by its section', () => {
    expect(sectionTitle('Marketing')).toBe('Outreach');
    expect(sectionTitle('Orders & invoices')).toBe('Sales');
    expect(sectionTitle('Customers')).toBe('Customers');
    expect(sectionTitle('Something else')).toBe('Something else');
  });
});
