import { describe, expect, it } from 'vitest';

import type { NavItem } from './nav.model';
import { areaForUrl, navItemForUrl } from './nav-access.guard';

const item = (route: string, label = route): NavItem => ({ label, icon: 'home', route });

describe('navItemForUrl', () => {
  const items = [item('/settings'), item('/settings/billing'), item('/templates'), item('/home')];

  it('matches a menu route exactly, ignoring query, fragment and a trailing slash', () => {
    expect(navItemForUrl('/templates', items)?.route).toBe('/templates');
    expect(navItemForUrl('/templates/?status=draft#top', items)?.route).toBe('/templates');
  });

  it('picks the longest route that prefixes the path', () => {
    expect(navItemForUrl('/settings/billing/invoices', items)?.route).toBe('/settings/billing');
    expect(navItemForUrl('/settings/members', items)?.route).toBe('/settings');
  });

  it('does not treat a shared word start as a prefix', () => {
    expect(navItemForUrl('/templates-library', items)).toBeUndefined();
  });

  it('returns nothing for a screen with no menu item', () => {
    expect(navItemForUrl('/profile', items)).toBeUndefined();
  });

  it('gives Payment reminders its own menu item, with the Automations rules it is opened under', () => {
    const found = navItemForUrl('/payment-reminders');
    expect(found?.route).toBe('/payment-reminders');
    expect(found?.label).toBe('Payment reminders');
    expect(found?.permission).toBe('AutoReach.Automations');
    expect(found?.feature).toBe('AutomationBuilder');
  });

  it('keeps Automations and its builder on the Automations item', () => {
    expect(navItemForUrl('/automations')?.route).toBe('/automations');
    expect(navItemForUrl('/automations/abc')?.route).toBe('/automations');
  });

  it('finds the real menu items by default', () => {
    expect(navItemForUrl('/inbox')?.permission).toBe('AutoReach.Inbox');
  });
});

describe('areaForUrl', () => {
  it('names the switchable area of a screen with no menu item', () => {
    expect(areaForUrl('/indiamart')).toBe('LeadSources');
    expect(areaForUrl('/indiamart/leads?x=1')).toBe('LeadSources');
    expect(areaForUrl('/projects/tender-feed')).toBe('Tenders');
    expect(areaForUrl('/instagram/oauth-callback')).toBe('Instagram');
    expect(areaForUrl('/messenger/oauth-callback')).toBe('Messenger');
  });

  it('ties the backorder and document posting screens to their plan features', () => {
    expect(areaForUrl('/sales/backorders')).toBe('SalesAndPurchasing');
    expect(areaForUrl('/finance/document-posting')).toBe('Finance');
    expect(areaForUrl('/sales/orders')).toBeUndefined();
  });

  it('is empty for a screen that is not under an area, or only shares a prefix', () => {
    expect(areaForUrl('/inbox')).toBeUndefined();
    expect(areaForUrl('/projects/tender-feed-archive')).toBeUndefined();
    expect(areaForUrl('/indiamartx')).toBeUndefined();
  });
});
