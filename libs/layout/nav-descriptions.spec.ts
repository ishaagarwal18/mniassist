import { describe, expect, it } from 'vitest';
import { NAV } from './nav.model';
import { NAV_DESCRIPTIONS } from './nav-descriptions';

describe('menu page descriptions', () => {
  const routes = NAV.flatMap((g) => g.items.map((i) => i.route));

  it('gives every menu page a description', () => {
    expect(routes.filter((r) => !NAV_DESCRIPTIONS[r])).toEqual([]);
  });

  it('keeps none for a page that is no longer in the menu', () => {
    expect(Object.keys(NAV_DESCRIPTIONS).filter((r) => !routes.includes(r))).toEqual([]);
  });

  it('keeps each to one short line', () => {
    const long = Object.entries(NAV_DESCRIPTIONS).filter(([, d]) => d.length > 60);
    expect(long).toEqual([]);
  });
});
