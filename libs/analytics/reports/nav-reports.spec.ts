import { describe, expect, it } from 'vitest';

import { NAV } from '@autoreach/layout/nav.model';
import { REPORT_GROUPS } from './reports-hub';

const items = NAV.flatMap((g) => g.items);

describe('sidebar menu and reports', () => {
  it('lists every report kept off the sidebar on All reports', () => {
    const listed = new Set(REPORT_GROUPS.flatMap((g) => g.reports.map((r) => r.route)));
    for (const item of items.filter((i) => i.menu === 'reports')) {
      expect(listed.has(item.route), item.route).toBe(true);
    }
  });
});
