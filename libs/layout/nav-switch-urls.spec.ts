import { describe, expect, it } from 'vitest';
import type { PermissionService } from '@abp/ng.core';

import { canOpenUrl } from './nav-access.guard';
import type { CurrentUserService } from '@autoreach/core/services/current-user.service';
import type { PlanService } from '@autoreach/core/services/plan.service';

const off = new Set(['whatsapp', 'whatsappcalls', 'sms', 'voice']);
const plan = {
  isSwitchedOff: (n?: string | null) => !!n && off.has(n.toLowerCase()),
  hasPlan: () => true,
  hasFeature: () => true,
  edition: () => 0,
} as unknown as PlanService;
const permissions = { getGrantedPolicy: () => true } as unknown as PermissionService;
const account = {
  isHostAdmin: () => false,
  isHost: () => false,
  isAuthenticated: () => true,
} as unknown as CurrentUserService;

describe('a typed address for a switched-off screen', () => {
  it.each([
    '/channels/numbers',
    '/channels/migrate',
    '/channels/widget',
    '/analytics/ads',
    '/calls/whatsapp',
  ])('is refused: %s', (url) => expect(canOpenUrl(url, permissions, plan, account)).toBe(false));

  it.each(['/contacts', '/campaigns', '/inbox', '/channels', '/settings/email-sending'])(
    'still opens: %s',
    (url) => expect(canOpenUrl(url, permissions, plan, account)).toBe(true),
  );
});
