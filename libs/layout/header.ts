import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PermissionService } from '@abp/ng.core';
import { ArIcon } from '@autoreach/ui/icon';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { InboxService } from '@autoreach/core/services/inbox.service';
import { OpsService } from '@autoreach/core/services/ops.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { canAccessNavItem } from '@autoreach/core/auth/permission';
import { CommandPalette, shortcutLabel } from './command-palette.service';
import { NavDrawer } from './nav-drawer';
import { ArGroupSwitcher } from './group-switcher';
import { NAV } from './nav.model';
import { PageContextService } from './page-context.service';

/**
 * The strip above every screen's top bar: one search button, as wide as the top bar below it, that
 * opens the command palette. On a phone it also carries the button that opens the menu drawer.
 */
@Component({
  selector: 'ar-header',
  imports: [ArIcon, ArGroupSwitcher, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="hd__menu"
      [attr.aria-label]="i18n.t('Open the menu')"
      [attr.aria-expanded]="drawer.open()"
      (click)="drawer.toggle()"
    >
      <ar-icon name="menu" [size]="18" />
    </button>
    <!-- The workspace a tenant user works in. A host (platform) user is in no workspace, so there is nothing to name. -->
    @if (account.tenantName(); as name) {
      <div class="hd__ws" [title]="name">
        <span class="hd__ws-label">{{ i18n.t('Workspace') }}</span>
        <span class="hd__ws-name">{{ name }}</span>
      </div>
    }
    <button
      type="button"
      class="hd__search"
      [attr.aria-label]="i18n.t('Open the command palette')"
      (click)="palette.open()"
    >
      <ar-icon name="search" [size]="15" />
      <span class="hd__search-text">{{ i18n.t('Search pages and actions') }}</span>
      <kbd class="hd__kbd">{{ shortcut }}</kbd>
    </button>
    <ar-group-switcher class="hd__group" />
    <!-- From the right edge: notifications, inbox, help, sign out. -->
    <!-- Left to right: inbox, notifications, help, sign out (the right-most). -->
    <div class="hd__tools">
      @if (showInbox()) {
        <a
          class="hd__tool"
          routerLink="/inbox"
          routerLinkActive="hd__tool--active"
          [attr.aria-label]="
            inboxBadge() ? i18n.t('Inbox, {0} new', inboxBadge() ?? 0) : i18n.t('Inbox')
          "
          [title]="i18n.t('Inbox')"
        >
          <ar-icon name="inbox" [size]="19" />
          @if (inboxBadge(); as count) {
            <span class="hd__badge">{{ count > 99 ? '99+' : count }}</span>
          }
        </a>
      }
      @if (showNotifications()) {
        <a
          class="hd__tool"
          routerLink="/notifications"
          routerLinkActive="hd__tool--active"
          [attr.aria-label]="
            notificationsBadge()
              ? i18n.t('Notifications, {0} new', notificationsBadge() ?? 0)
              : i18n.t('Notifications')
          "
          [title]="i18n.t('Notifications')"
        >
          <ar-icon name="bell" [size]="19" />
          @if (notificationsBadge(); as count) {
            <span class="hd__badge">{{ count > 99 ? '99+' : count }}</span>
          }
        </a>
      }
      <button
        type="button"
        class="hd__tool"
        [class.hd__tool--active]="page.helpOpen()"
        [attr.aria-expanded]="page.helpOpen()"
        [attr.aria-label]="
          page.title() ? i18n.t('Help: about {0}', i18n.t(page.title())) : i18n.t('Help')
        "
        [title]="i18n.t('Help')"
        (click)="toggleHelp($event)"
      >
        <ar-icon name="help" [size]="19" />
      </button>
      <button
        type="button"
        class="hd__signout"
        [attr.aria-label]="i18n.t('Sign out')"
        [title]="i18n.t('Sign out')"
        (click)="account.logout()"
      >
        <ar-icon name="logout" [size]="18" />
        <span class="hd__signout-text">{{ i18n.t('Sign out') }}</span>
      </button>
    </div>
  `,
  styleUrl: './header.scss',
})
export class ArHeader {
  protected readonly i18n = inject(LanguageService);
  protected readonly drawer = inject(NavDrawer);
  protected readonly account = inject(CurrentUserService);
  protected readonly page = inject(PageContextService);
  private readonly permissions = inject(PermissionService);
  private readonly plan = inject(PlanService);
  private readonly inbox = inject(InboxService);
  private readonly ops = inject(OpsService);
  private readonly items = NAV.flatMap((g) => g.items);
  protected readonly palette = inject(CommandPalette);
  protected readonly shortcut = shortcutLabel();

  /** Each icon shows only to someone who may open its page, by the same checks as the menu. */
  private canOpen(route: string): boolean {
    this.account.permissionState();
    this.plan.plan();
    this.plan.features();
    this.account.isHost();
    const item = this.items.find((i) => i.route === route);
    return item ? canAccessNavItem(item, this.permissions, this.plan, this.account) : true;
  }

  protected readonly showInbox = computed(() => this.canOpen('/inbox'));
  protected readonly showNotifications = computed(() => this.canOpen('/notifications'));
  protected readonly inboxBadge = computed(() => this.inbox.unassignedCount() || null);
  protected readonly notificationsBadge = computed(() => this.ops.unreadCount() || null);

  /** The help panel is drawn by the right toolbar; this button opens it. */
  protected toggleHelp(event: Event): void {
    event.stopPropagation();
    this.page.toggleHelp();
  }
}
