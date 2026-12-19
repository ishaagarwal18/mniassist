import { describe, expect, it } from 'vitest';
import { PermissionService } from '@abp/ng.core';

import { PlanEdition } from '@autoreach/api/billing/plan-edition.enum';
import { SubscriptionPlan } from '@autoreach/api/billing/subscription-plan.enum';
import { NavItem } from '@autoreach/layout/nav.model';
import { canAccessNavItem } from './permission';
import { PlanService } from '../services/plan.service';
import { CurrentUserService } from '../services/current-user.service';

function createMockPermissions(grants: Record<string, boolean> = {}): PermissionService {
  return {
    getGrantedPolicy: (name: string) => {
      const parts = name.split('||').map((p) => p.trim());
      return parts.some((p) => Boolean(grants[p]));
    },
    configState: {
      getAll: () => ({
        currentUser: { isAuthenticated: true, tenantId: 't-1' },
        currentTenant: { isAvailable: true, id: 't-1' },
      }),
    },
  } as unknown as PermissionService;
}

function createMockAccount(isHost = false, isHostAdmin = false): CurrentUserService {
  return {
    isHost: () => isHost,
    isHostAdmin: () => isHostAdmin,
    isAuthenticated: () => true,
    tenantName: () => (isHost ? '' : 'Acme Corp'),
  } as unknown as CurrentUserService;
}

function createMockPlanService(
  plan: SubscriptionPlan,
  features: string[] = [],
  edition: PlanEdition = PlanEdition.General,
  switchedOff: string[] = [],
): PlanService {
  const off = new Set(switchedOff.map((f) => f.toLowerCase()));
  const normFeatures = new Set(features.map((f) => f.toLowerCase()));
  return {
    plan: () => plan,
    edition: () => edition,
    hasPlan: (minPlan: SubscriptionPlan | undefined | null) => {
      if (minPlan == null) return true;
      return plan >= minPlan;
    },
    hasFeature: (feat: string | undefined | null) => {
      if (!feat) return true;
      return normFeatures.has(feat.toLowerCase());
    },
    isSwitchedOff: (name: string | undefined | null) => !!name && off.has(name.toLowerCase()),
  } as unknown as PlanService;
}

describe('canAccessNavItem - Plan and Permission gating', () => {
  const inboxItem: NavItem = {
    label: 'Inbox',
    icon: 'inbox',
    route: '/inbox',
    permission: 'AutoReach.Inbox',
    tenantOnly: true,
  };

  const automationsItem: NavItem = {
    label: 'Automations',
    icon: 'automation',
    route: '/automations',
    permission: 'AutoReach.Automations',
    feature: 'AutomationBuilder',
    tenantOnly: true,
  };

  const quotationsItem: NavItem = {
    label: 'Quotations',
    icon: 'quotation',
    route: '/quotations',
    permission: 'AutoReach.Quotations',
    feature: 'PipelineCrm',
    tenantOnly: true,
  };

  const networkItem: NavItem = {
    label: 'Dealer network',
    icon: 'tower',
    route: '/network',
    permission: 'AutoReach.Network',
    feature: 'OemNetwork',
    tenantOnly: true,
  };

  const platformConsoleItem: NavItem = {
    label: 'Console',
    icon: 'globe',
    route: '/platform',
    permission: 'AutoReach.Administration.ViewPlatformMetrics',
    hostOnly: true,
  };

  it('allows Starter plan to see Inbox if permission is granted', () => {
    const permissions = createMockPermissions({ 'AutoReach.Inbox': true });
    const plan = createMockPlanService(SubscriptionPlan.Starter, []);
    const account = createMockAccount(false);

    expect(canAccessNavItem(inboxItem, permissions, plan, account)).toBe(true);
  });

  it('hides Inbox if user role lacks permission even if plan allows it', () => {
    const permissions = createMockPermissions({ 'AutoReach.Inbox': false });
    const plan = createMockPlanService(SubscriptionPlan.Starter, []);
    const account = createMockAccount(false);

    expect(canAccessNavItem(inboxItem, permissions, plan, account)).toBe(false);
  });

  it('hides Automations on Starter plan even if role has permission', () => {
    const permissions = createMockPermissions({ 'AutoReach.Automations': true });
    const plan = createMockPlanService(SubscriptionPlan.Starter, []);
    const account = createMockAccount(false);

    expect(canAccessNavItem(automationsItem, permissions, plan, account)).toBe(false);
  });

  it('shows Automations on Growth plan when feature is unlocked and permission granted', () => {
    const permissions = createMockPermissions({ 'AutoReach.Automations': true });
    const plan = createMockPlanService(SubscriptionPlan.Growth, ['AutomationBuilder']);
    const account = createMockAccount(false);

    expect(canAccessNavItem(automationsItem, permissions, plan, account)).toBe(true);
  });

  it('shows Automations on Starter if granted via add-on feature', () => {
    const permissions = createMockPermissions({ 'AutoReach.Automations': true });
    const plan = createMockPlanService(SubscriptionPlan.Starter, ['AutomationBuilder']);
    const account = createMockAccount(false);

    expect(canAccessNavItem(automationsItem, permissions, plan, account)).toBe(true);
  });

  it('hides Quotations on Growth plan, but shows on Pro plan', () => {
    const permissions = createMockPermissions({ 'AutoReach.Quotations': true });
    const growthPlan = createMockPlanService(SubscriptionPlan.Growth, ['AutomationBuilder']);
    const proPlan = createMockPlanService(SubscriptionPlan.Pro, [
      'AutomationBuilder',
      'PipelineCrm',
    ]);
    const account = createMockAccount(false);

    expect(canAccessNavItem(quotationsItem, permissions, growthPlan, account)).toBe(false);
    expect(canAccessNavItem(quotationsItem, permissions, proPlan, account)).toBe(true);
  });

  it('hides Dealer network on Pro plan, but shows on Enterprise plan', () => {
    const permissions = createMockPermissions({ 'AutoReach.Network': true });
    const proPlan = createMockPlanService(SubscriptionPlan.Pro, ['PipelineCrm']);
    const entPlan = createMockPlanService(SubscriptionPlan.Enterprise, [
      'PipelineCrm',
      'OemNetwork',
    ]);
    const account = createMockAccount(false);

    expect(canAccessNavItem(networkItem, permissions, proPlan, account)).toBe(false);
    expect(canAccessNavItem(networkItem, permissions, entPlan, account)).toBe(true);
  });

  it('requires both host context and the grant for platform pages', () => {
    // Since 6 Nov the menu no longer splits host and workspace items: a host user with the grant sees a
    // workspace screen, and the server's host-side permissions keep platform screens away from workspaces.
    const hostWithQuotes = createMockPermissions({
      'AutoReach.Administration.ViewPlatformMetrics': true,
      'AutoReach.Quotations': true,
    });
    const hostWithout = createMockPermissions({
      'AutoReach.Administration.ViewPlatformMetrics': true,
    });
    const entPlan = createMockPlanService(SubscriptionPlan.Enterprise, ['PipelineCrm']);
    const hostAccount = createMockAccount(true);
    const tenantAccount = createMockAccount(false);

    expect(canAccessNavItem(platformConsoleItem, hostWithQuotes, entPlan, hostAccount)).toBe(true);
    expect(canAccessNavItem(quotationsItem, hostWithQuotes, entPlan, hostAccount)).toBe(true);
    expect(canAccessNavItem(quotationsItem, hostWithout, entPlan, hostAccount)).toBe(false);

    expect(canAccessNavItem(platformConsoleItem, hostWithQuotes, entPlan, tenantAccount)).toBe(
      false,
    );
  });

  it('requires grants for host administrators and allows their plan override', () => {
    const permissions = createMockPermissions({ 'AutoReach.Quotations': true });
    const plan = createMockPlanService(SubscriptionPlan.Starter);
    const account = createMockAccount(true, true);

    expect(canAccessNavItem(platformConsoleItem, permissions, plan, account)).toBe(false);
    expect(canAccessNavItem(quotationsItem, permissions, plan, account)).toBe(true);
  });
});

describe('canAccessNavItem - editions', () => {
  const contacts: NavItem = {
    label: 'Contacts',
    icon: 'inbox',
    route: '/contacts',
    permission: 'AutoReach.Contacts',
    tenantOnly: true,
  };
  const templates: NavItem = {
    label: 'Templates',
    icon: 'inbox',
    route: '/templates',
    permission: 'AutoReach.Templates',
    tenantOnly: true,
  };
  const channels: NavItem = {
    label: 'Numbers',
    icon: 'inbox',
    route: '/channels/numbers',
    permission: 'AutoReach.Channels',
    tenantOnly: true,
  };
  const voice: NavItem = {
    label: 'Voice agents',
    icon: 'inbox',
    route: '/calls/ai-agents',
    permission: 'AutoReach.Voice',
    tenantOnly: true,
  };
  const perms = createMockPermissions({
    'AutoReach.Contacts': true,
    'AutoReach.Templates': true,
    'AutoReach.Channels': true,
    'AutoReach.Voice': true,
  });
  const account = createMockAccount();

  it('leaves a WhatsApp API workspace with its API screens only', () => {
    const api = createMockPlanService(SubscriptionPlan.Starter, [], PlanEdition.WhatsAppApi);
    expect(canAccessNavItem(templates, perms, api, account)).toBe(true);
    expect(canAccessNavItem(channels, perms, api, account)).toBe(true);
    expect(canAccessNavItem(contacts, perms, api, account)).toBe(false);
    expect(canAccessNavItem(voice, perms, api, account)).toBe(false);
  });

  it('shows the whole menu, cut by plan, to every other edition', () => {
    for (const edition of [PlanEdition.General, PlanEdition.Crm, PlanEdition.Oem]) {
      const plan = createMockPlanService(SubscriptionPlan.Pro, [], edition);
      expect(canAccessNavItem(contacts, perms, plan, account)).toBe(true);
    }
  });

  it('never narrows the menu for the platform administrator', () => {
    const api = createMockPlanService(SubscriptionPlan.Starter, [], PlanEdition.WhatsAppApi);
    expect(canAccessNavItem(contacts, perms, api, createMockAccount(true, true))).toBe(true);
  });
});

describe('canAccessNavItem - the host off switch', () => {
  const linkedIn: NavItem = {
    label: 'LinkedIn leads',
    icon: 'inbox',
    route: '/linkedin',
    permission: 'AutoReach.Channels',
    area: 'LinkedIn',
    tenantOnly: true,
  };
  const voice: NavItem = {
    label: 'AI agents',
    icon: 'inbox',
    route: '/calls/ai-agents',
    permission: 'AutoReach.Channels',
    feature: 'Voice',
    tenantOnly: true,
  };

  it('hides an area the host switched off, and only that area', () => {
    const permissions = createMockPermissions({ 'AutoReach.Channels': true });
    const account = createMockAccount();
    const on = createMockPlanService(SubscriptionPlan.Pro, ['Voice']);
    const off = createMockPlanService(SubscriptionPlan.Pro, ['Voice'], PlanEdition.General, [
      'LinkedIn',
    ]);

    expect(canAccessNavItem(linkedIn, permissions, on, account)).toBe(true);
    expect(canAccessNavItem(linkedIn, permissions, off, account)).toBe(false);
    expect(canAccessNavItem(voice, permissions, off, account)).toBe(true);
  });

  it('hides a plan feature the host switched off even though the plan includes it', () => {
    const permissions = createMockPermissions({ 'AutoReach.Channels': true });
    const off = createMockPlanService(SubscriptionPlan.Pro, ['Voice'], PlanEdition.General, [
      'Voice',
    ]);

    expect(canAccessNavItem(voice, permissions, off, createMockAccount())).toBe(false);
  });
});
