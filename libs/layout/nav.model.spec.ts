import { describe, expect, it } from 'vitest';

import { HUB_ROUTE, NAV } from './nav.model';

const items = NAV.flatMap((g) => g.items);

describe('sidebar menu', () => {
  it('keeps every sidebar group short enough to scan', () => {
    for (const group of NAV) {
      const inSidebar = group.items.filter((i) => !i.menu && !i.top);
      // The platform group is only ever seen by the few people who run the platform, and each page there is a separate admin
      // job (workspaces, plans, API customers, gateways…), so it is allowed one more than a group every customer sees.
      const limit = group.heading === 'Platform' ? 10 : 9;
      expect(inSidebar.length, group.heading ?? 'top').toBeLessThanOrEqual(limit);
    }
  });

  it('has a sidebar item for each hub', () => {
    for (const route of Object.values(HUB_ROUTE)) {
      const hub = items.find((i) => i.route === route);
      expect(hub, route).toBeDefined();
      expect(hub?.menu, route).toBeUndefined();
    }
  });

  it('gives each page one menu entry', () => {
    const routes = items.map((i) => i.route);
    expect(new Set(routes).size).toBe(routes.length);
  });
});
