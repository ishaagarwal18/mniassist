import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PermissionService } from '@abp/ng.core';

import { NAV, NavItem } from './nav.model';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { canAccessNavItem, checkPolicy } from '@autoreach/core/auth/permission';

const NAV_ITEMS: readonly NavItem[] = NAV.flatMap((g) => g.items);

// These pages open an action directly and require its grant in addition to module access.
const ACTION_PERMISSIONS: Readonly<Record<string, string>> = {
  '/meetings/new': 'AutoReach.Activities.Create',
  '/contacts/new': 'AutoReach.Contacts.Create',
  '/contacts/:id/edit': 'AutoReach.Contacts.Update',
  '/contacts/accounts/new': 'AutoReach.Contacts.Create',
  '/contacts/accounts/:accountId/edit': 'AutoReach.Contacts.Update',
  '/campaigns/new': 'AutoReach.Campaigns.Create',
  // The Templates menu opens for any of the three kinds; each page needs its own permission.
  '/templates': 'AutoReach.Templates',
  '/templates/sms': 'AutoReach.Channels.Manage',
  '/templates/email': 'AutoReach.TextTemplates',
  '/templates/new': 'AutoReach.Templates.Create',
  '/templates/:id/edit': 'AutoReach.Templates.Update',
  '/enquiries/new': 'AutoReach.Pipeline.Create',
  '/quotations/new': 'AutoReach.Quotations.Create',
  '/quotations/:id/edit': 'AutoReach.Quotations.Update',
  '/sales/backorders': 'AutoReach.SalesOrders',
  '/finance/document-posting': 'AutoReach.ChartOfAccounts',
  '/stock/expiring': 'AutoReach.Inventory',
  '/sales/orders/new': 'AutoReach.SalesOrders.Create',
  '/sales/orders/:id/edit': 'AutoReach.SalesOrders.Update',
  '/sales/challans/new': 'AutoReach.DeliveryChallans.Create',
  '/sales/challans/:id/edit': 'AutoReach.DeliveryChallans.Update',
  '/sales/invoices/new': 'AutoReach.SalesInvoices.Create',
  // In the Stock and Purchasing menus and linked from the Stock page: any stock user can open them; approving needs its own permission on the buttons.
  '/stock/counts': 'AutoReach.Inventory',
  '/stock/adjustments': 'AutoReach.Inventory',
  '/stock/quality': 'AutoReach.Inventory',
  '/stock/fulfilment': 'AutoReach.Inventory',
  '/stock/parts': 'AutoReach.Inventory',
  '/purchasing/requisitions': 'AutoReach.Inventory',
  '/purchasing/returns': 'AutoReach.Inventory',
  // Purchase orders and suppliers are changed under the stock permission on the server (PurchasingAppService).
  '/purchasing/orders/new': 'AutoReach.Inventory.Manage',
  '/purchasing/orders/:id/edit': 'AutoReach.Inventory.Manage',
  '/purchasing/suppliers/new': 'AutoReach.Inventory.Manage',
  '/purchasing/suppliers/:id/edit': 'AutoReach.Inventory.Manage',
  '/purchasing/grn/new': 'AutoReach.GoodsReceiptNotes.Create',
  '/purchasing/bills/new': 'AutoReach.VendorBills.Create',
  '/purchasing/debit-notes/new': 'AutoReach.VendorDebitNotes.Create',
  // Each is the permission the server checks when the page saves.
  '/quotations/import': 'AutoReach.Quotations.Import',
  '/helpdesk/new': 'AutoReach.Helpdesk.Create',
  '/calls/ai-agents/new': 'AutoReach.Channels.Manage',
  '/calls/ai-batches/new': 'AutoReach.Campaigns.Create',
  '/calls/ai-batches/:id/edit': 'AutoReach.Campaigns.Update',
  '/channels/voice-ivr/prompts/new': 'AutoReach.Channels.Manage',
  '/channels/catalogue/new': 'AutoReach.Channels.Manage',
  '/channels/catalogue/:id/edit': 'AutoReach.Channels.Manage',
  '/channels/telecom/new': 'AutoReach.Telecom.Manage',
  '/network/dealers/:id/edit': 'AutoReach.Network.Manage',
  '/oem/registrations/new': 'AutoReach.Spa.Create',
  '/oem/spa/new': 'AutoReach.Spa.Create',
  '/compliance/breaches/new': 'AutoReach.Compliance.ManageBreaches',
  '/settings/integrations/endpoints/new': 'AutoReach.Integrations.Manage',
  '/settings/ai-assistant/articles/new': 'AutoReach.Integrations.Manage',
  '/settings/ai-assistant/articles/:id/edit': 'AutoReach.Integrations.Manage',
  '/resellers/:id/edit': 'AutoReach.Resellers.ManagePartners',
  '/resellers/:id/clients/new': 'AutoReach.Resellers.ManageClients',
  '/admin/tenants/new': 'AutoReach.Administration.ManageTenants',
  '/platform/feature-flags/new': 'AutoReach.Administration.ManageTenants',
  '/platform/feature-flags/:id/edit': 'AutoReach.Administration.ManageTenants',
  '/platform/status/new': 'AutoReach.Administration.ManageTenants',
  '/platform/status/:id/edit': 'AutoReach.Administration.ManageTenants',
  '/installed-base/new': 'AutoReach.InstalledBase.Create',
  '/field/machine/:id': 'AutoReach.InstalledBase.Twin',
  '/projects/new': 'AutoReach.Projects.Create',
  '/projects/:id/edit': 'AutoReach.Projects.Update',
  '/documents/new': 'AutoReach.Library.Create',
  '/documents/:id/edit': 'AutoReach.Library.Update',
  '/documents/products/new': 'AutoReach.Library.Create',
  '/documents/products/import': 'AutoReach.Library.Create',
  '/documents/products/:id/edit': 'AutoReach.Library.Update',
  '/documents/price-lists/new': 'AutoReach.Library.Create',
  '/documents/price-lists/:id/edit': 'AutoReach.Library.Update',
  '/channels/connect': 'AutoReach.Channels.Onboard',
  '/channels/:id/voice-agent': 'AutoReach.Channels.Manage',
  '/channels/sms': 'AutoReach.Channels.Manage',
  '/campaigns/:id/ab-test': 'AutoReach.Campaigns',
  '/settings/teams/new': 'AutoReach.Teams.Manage',
  '/settings/teams/:id/edit': 'AutoReach.Teams.Manage',
  '/templates/email/new': 'AutoReach.TextTemplates.Edit',
  '/platform/rates/new': 'AutoReach.Administration.ManageRateCards',
  '/finance/journal-entries/new': 'AutoReach.JournalEntries.Create',
  '/finance/journal-entries/:id/edit': 'AutoReach.JournalEntries.Create',
  '/finance/chart-of-accounts/new': 'AutoReach.ChartOfAccounts.Create',
  '/field-service/tickets/new': 'AutoReach.ServiceTickets.Create',
  '/field-service/tickets/:id/assign': 'AutoReach.ServiceTickets.Assign',
  '/field-service/tickets/:id/spares': 'AutoReach.ServiceTickets.Update',
  '/field-service/amc/new': 'AutoReach.AmcContracts.Create',
  '/field-service/amc/renew/:id': 'AutoReach.AmcContracts.Renew',
  '/field-service/amc/record-visit/:contractId/:visitId': 'AutoReach.AmcContracts.Update',
  '/manufacturing/bom/new': 'AutoReach.BillOfMaterials.Create',
  '/manufacturing/bom/:id/edit': 'AutoReach.BillOfMaterials.Update',
  '/manufacturing/work-orders/new': 'AutoReach.WorkOrders.Create',
  '/billing/invoices/reconcile': 'AutoReach.Billing.Reconcile',
  '/compliance/requests/new': 'AutoReach.Compliance.HandleRequests',
  '/field-service/remote-maintenance/new': 'AutoReach.RemoteMaintenance.Diagnose',
  '/channels/:id/health': 'AutoReach.Channels.ViewHealth',
  '/settings/support-access/grant': 'AutoReach.SupportAccess.Grant',
};

// Screens that have no menu item of their own but belong to one: they follow its permission and plan rules. Without this entry a
// screen like Payment reminders (opened from the Automations page) is refused to everyone, because a page with no menu match must declare its own access rule.
/**
 * Screens with no menu item of their own that belong to an area the host can switch off. A URL under one of these routes is
 * refused when the area is off for the workspace, as for a menu item.
 */
const AREA_OF_URL: Readonly<Record<string, string>> = {
  '/indiamart': 'LeadSources',
  '/projects/tender-feed': 'Tenders',
  '/messenger': 'Messenger',
  '/instagram': 'Instagram',
  // These have menu items now (Stock, Finance); the entries stay so a bookmarked URL is still refused when the plan feature is off.
  '/sales/backorders': 'SalesAndPurchasing',
  '/finance/document-posting': 'Finance',
};

/** The switchable area a URL belongs to when its screen has no menu item of its own. */
export function areaForUrl(url: string): string | undefined {
  const path = url.split(/[?#;]/)[0].toLowerCase();
  const route = Object.keys(AREA_OF_URL).find((r) => path === r || path.startsWith(r + '/'));
  return route ? AREA_OF_URL[route] : undefined;
}

/** Screens that borrow another menu item's rules; none now that Payment reminders has its own entry. */
const BELONGS_TO: Readonly<Record<string, string>> = {};

/**
 * The menu item a URL belongs to: the one whose route is the longest prefix of the path
 * (`/settings/members` → the Settings item). Undefined for a screen with no menu item.
 */
export function navItemForUrl(
  url: string,
  items: readonly NavItem[] = NAV_ITEMS,
): NavItem | undefined {
  const raw = url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  const path = BELONGS_TO[raw] ?? raw;
  let best: NavItem | undefined;
  for (const item of items) {
    const route = item.route.replace(/\/+$/, '');
    if (path === route || path.startsWith(route + '/')) {
      if (!best || route.length > best.route.length) best = item;
    }
  }
  return best;
}

/**
 * Whether this account may open a screen, by the same rule as the menu: permission and
 * host/tenant side (plan and feature gates are left to the screens). True for a screen with no
 * menu item. Use it to hide links into other screens.
 */
export function canOpenUrl(
  url: string,
  permissions: PermissionService,
  plan: PlanService,
  account: CurrentUserService,
): boolean {
  const item = navItemForUrl(url);
  // Plan and feature gates are left to the screens, but the host's off switch is not: a switched-off area cannot be opened by URL.
  if (plan.isSwitchedOff(areaForUrl(url))) return false;
  if (item && (plan.isSwitchedOff(item.area) || plan.isSwitchedOff(item.feature))) return false;
  return (
    !item ||
    canAccessNavItem({ ...item, plan: undefined, feature: undefined }, permissions, plan, account)
  );
}

/**
 * Whether a link to this screen belongs on a hub page (Settings, All reports) for this account:
 * the full menu rule, plan and feature gates included, since those pages stand in for menu items.
 * True for a screen with no menu item.
 */
export function showsInMenu(
  url: string,
  permissions: PermissionService,
  plan: PlanService,
  account: CurrentUserService,
): boolean {
  const item = navItemForUrl(url);
  return !item || canAccessNavItem(item, permissions, plan, account);
}

/**
 * Keeps typed-in URLs in line with the menu: a screen whose menu item is hidden for this
 * account can't be opened by URL either. Use the matched route so URL encoding and
 * matrix parameters cannot change the policy lookup. Pages without a menu match
 * must declare their own access rule.
 */
export const navAccessGuard: CanActivateFn = async (route) => {
  const path =
    '/' +
    route.pathFromRoot
      .map((part) => part.routeConfig?.path)
      .filter(Boolean)
      .join('/');
  const item = navItemForUrl(path);
  const permission = ACTION_PERMISSIONS[path];
  const permissions = inject(PermissionService);
  const plan = inject(PlanService);
  const account = inject(CurrentUserService);
  const toasts = inject(ToastService);
  const router = inject(Router);

  // The host's off switches come with the plan answer. On a fresh load (a typed address, a refresh) that answer may not have
  // arrived yet, and a switched-off screen would open for a moment: wait for it first.
  await plan.whenLoaded();

  if (
    (item || permission || route.data['authenticatedOnly'] === true) &&
    checkPolicy(permission, permissions) &&
    canOpenUrl(path, permissions, plan, account)
  ) {
    return true;
  }

  toasts.warning('You do not have permission to open this page.', 'No access');
  return router.createUrlTree(['/home']);
};
