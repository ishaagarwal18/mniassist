import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  Injector,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, of } from 'rxjs';
import { ArIcon } from '@autoreach/ui/icon';
import { ArBrand } from './brand';
import { BrandingStore } from '@autoreach/core/services/branding.store';
import { NavDrawer } from './nav-drawer';
import { SubNavService } from './sub-nav.service';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { PageContextService } from './page-context.service';
import { resolveNavTrail } from './nav-trail.logic';
import { NAV, visibleForSetup } from './nav.model';
import { sectionTitle } from './nav-sections';
import { CommandPalette, shortcutLabel } from './command-palette.service';
import { QUICK_ACTIONS } from './command-palette.logic';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { PermissionService } from '@abp/ng.core';
import { PlanService } from '@autoreach/core/services/plan.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { canAccessNavItem } from '@autoreach/core/auth/permission';
import { CockpitOriginService } from './cockpit-origin.service';
import { pathOf } from './cockpit-origin.logic';

/**
 * Every screen's header: displays responsive breadcrumbs (e.g. "Customers -> Contacts").
 * Shows basic, clean breadcrumbs when the sidebar is expanded;
 * transforms into an interactive dropdown switcher when the sidebar is collapsed.
 */
@Component({
  selector: 'ar-topbar',
  imports: [ArIcon, RouterLink, ArBrand],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.tb--under-strip]': 'underStrip()' },
  template: `
    <button
      type="button"
      class="tb__menu"
      [attr.aria-label]="i18n.t('Open the menu')"
      [attr.aria-expanded]="drawer.open()"
      (click)="drawer.toggle()"
    >
      <ar-icon name="menu" [size]="18" />
    </button>
    <ar-brand
      class="tb__brand"
      size="sm"
      destination="/home"
      iconOnly
      [logoSrc]="branding.logoDataUrl()"
    />
    <div class="tb__titles">
      <div class="tb__title-row">
        <nav class="tb__breadcrumb" aria-label="Breadcrumb">
          @if (cockpitCrumb(); as cc) {
            <!-- Opened from Customer 360 / Vendor 360 / a campaign: the way back to that customer, supplier or campaign -->
            <a
              class="tb__crumb-link"
              [routerLink]="cc.groupRoute"
              [title]="i18n.t('Go to {0}', i18n.t(cc.groupPage))"
            >
              {{ i18n.t(cc.group) }}
            </a>
            <span class="tb__crumb-sep" aria-hidden="true">
              <ar-icon name="chevron" [size]="12" />
            </span>
            <a
              class="tb__crumb-link tb__crumb-link--cockpit"
              [routerLink]="cc.link"
              [title]="i18n.t(cc.backTitle)"
            >
              {{ i18n.t(cc.cockpit) }}
              @if (cc.name) {
                <span class="tb__crumb-name" translate="no">· {{ cc.name }}</span>
              }
            </a>
            <span class="tb__crumb-sep" aria-hidden="true">
              <ar-icon name="chevron" [size]="12" />
            </span>
          } @else if (groupHeading(); as g) {
            @if (g.toLowerCase() !== title().toLowerCase()) {
              <div class="tb__crumb-group-wrap">
                @if ((sidebarCollapsed() && !underStrip()) || groupLinkLeadsNowhere()) {
                  <!-- COLLAPSED SIDEBAR, no tab strip, or a group link that would go nowhere new:
                       Interactive Dropdown Switcher -->
                  <button
                    type="button"
                    class="tb__crumb-dropdown-btn"
                    [class.tb__crumb-dropdown-btn--open]="groupMenuOpen()"
                    [attr.aria-expanded]="groupMenuOpen()"
                    [attr.aria-label]="i18n.t('Browse pages in {0}', i18n.t(g))"
                    [title]="i18n.t('Browse pages in {0}', i18n.t(g))"
                    (click)="toggleGroupMenu($event)"
                  >
                    <span class="tb__crumb-group-text">{{ i18n.t(g) }}</span>
                    <ar-icon class="tb__crumb-chev" name="chevdown" [size]="11" />
                  </button>

                  @if (groupMenuOpen()) {
                    <div class="tb__group-dropdown" role="menu" (click)="$event.stopPropagation()">
                      <div class="tb__group-dropdown-head">
                        <span class="tb__group-dropdown-title">{{ i18n.t(g) }}</span>
                        <span class="tb__group-dropdown-count"
                          >{{ siblingItems().length }} pages</span
                        >
                      </div>
                      <div class="tb__group-dropdown-list">
                        @for (item of siblingItems(); track item.route) {
                          <a
                            class="tb__group-dropdown-item"
                            [class.tb__group-dropdown-item--active]="
                              item.route === activeItemRoute()
                            "
                            [routerLink]="item.route"
                            role="menuitem"
                            (click)="closeGroupMenu()"
                          >
                            <ar-icon [name]="item.icon" [size]="15" />
                            <span class="tb__group-dropdown-label">{{ i18n.t(item.label) }}</span>
                            @if (item.route === activeItemRoute()) {
                              <span class="tb__group-dropdown-current" aria-label="Current page"
                                >Current</span
                              >
                            }
                          </a>
                        }
                      </div>
                    </div>
                  }
                } @else {
                  <!-- EXPANDED SIDEBAR: Clean, Basic Breadcrumb Link -->
                  <a
                    class="tb__crumb-link"
                    [routerLink]="groupPrimaryRoute()"
                    [title]="i18n.t('Go to {0}', i18n.t(g))"
                  >
                    {{ i18n.t(g) }}
                  </a>
                }
              </div>

              @if (parentItem(); as p) {
                <span class="tb__crumb-sep" aria-hidden="true">
                  <ar-icon name="chevron" [size]="12" />
                </span>
                <a
                  class="tb__crumb-link"
                  [routerLink]="p.route"
                  [title]="i18n.t('Go to {0}', i18n.t(p.label))"
                >
                  {{ i18n.t(p.label) }}
                </a>
              }

              <span class="tb__crumb-sep" aria-hidden="true">
                <ar-icon name="chevron" [size]="12" />
              </span>
            }
          }
          <h1 class="tb__title">{{ title() }}</h1>
        </nav>
      </div>
      @if (subtitle()) {
        <p class="tb__sub">{{ subtitle() }}</p>
      }
    </div>
    <div class="tb__find">
      <button
        type="button"
        class="tb__search"
        [attr.aria-label]="i18n.t('Open the command palette')"
        (click)="palette.open()"
      >
        <ar-icon name="search" [size]="14" />
        <span class="tb__search-text">{{ i18n.t('Search pages and actions') }}</span>
        <kbd class="tb__kbd">{{ shortcut }}</kbd>
      </button>
      @if (createActions().length > 0) {
        <div class="tb__create-wrap">
          <button
            type="button"
            class="tb__create"
            aria-haspopup="menu"
            [attr.aria-expanded]="createOpen()"
            (click)="toggleCreate($event)"
          >
            <ar-icon name="plus" [size]="14" /> {{ i18n.t('Create') }}
          </button>
          @if (createOpen()) {
            <div class="tb__create-menu" role="menu" (click)="$event.stopPropagation()">
              @for (a of createActions(); track a.route) {
                <a
                  class="tb__create-item"
                  role="menuitem"
                  [routerLink]="a.route"
                  (click)="createOpen.set(false)"
                >
                  <ar-icon [name]="a.icon" [size]="15" /> {{ i18n.t(a.label) }}
                </a>
              }
            </div>
          }
        </div>
      }
    </div>
    <div class="tb__actions"><ng-content /></div>
    <button
      type="button"
      class="tb__util-btn"
      [attr.aria-label]="i18n.t('Open utilities menu')"
      [attr.aria-expanded]="pageContext.drawerOpen()"
      (click)="pageContext.toggleDrawer()"
    >
      <ar-icon name="dots" [size]="18" />
    </button>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      position: relative;
      z-index: 900;
      min-height: 56px;
      flex: none;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-1h) var(--ar-space-4);
      padding: var(--ar-space-2) var(--ar-space-6);
      background: var(--ar-header-bg);
      border-bottom: 1px solid var(--ar-line-200);
    }
    /* The title keeps a readable width; when the actions don't fit beside it they wrap under it. */
    .tb__titles {
      flex: 0 1 auto;
      min-width: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      column-gap: var(--ar-space-3h);
    }
    /* Narrower screens: the action buttons join the bar's own rows, so a page can keep its main
       button on the title's line and put filters on the next one. */
    @include bp.desktop {
      :host .tb__actions {
        display: contents;
      }
      /* Buttons sit at the right of the title's line; anything that wraps starts the next line. */
      :host .tb__titles {
        order: -2;
        margin-right: auto;
      }
    }
    .tb__brand {
      display: none;
      flex: none;
    }
    .tb__menu {
      display: none;
      flex: none;
      width: 34px;
      height: 34px;
      place-items: center;
      padding: 0;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-white);
      color: var(--ar-ink-700);
      cursor: pointer;
    }
    .tb__util-btn {
      display: none;
      flex: none;
      width: 34px;
      height: 34px;
      place-items: center;
      padding: 0;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-white);
      color: var(--ar-ink-700);
      cursor: pointer;
    }
    .tb__menu:hover,
    .tb__menu:focus-visible,
    .tb__util-btn:hover,
    .tb__util-btn:focus-visible {
      background: var(--ar-bg-100);
      color: var(--ar-ink-900);
    }
    /* Drawer shell: the sidebar is a drawer behind this button, and the header packs tighter. */
    @include bp.shell-drawer {
      :host {
        height: auto;
        min-height: 56px;
        flex-wrap: wrap;
        gap: var(--ar-space-2) var(--ar-space-2h);
        padding: var(--ar-space-2h) var(--ar-space-3);
      }
      .tb__menu {
        display: grid;
      }
      .tb__brand {
        display: block;
        order: -3;
      }
      .tb__menu {
        order: -4;
      }
      :host(.tb--under-strip) .tb__brand {
        display: none;
      }
      .tb__util-btn {
        display: grid;
        /* On the title's line, right after it (the title's auto margin pushes it right). */
        order: -2;
      }
      /* The section's tab strip above carries these two buttons instead. */
      :host(.tb--under-strip) .tb__menu,
      :host(.tb--under-strip) .tb__util-btn {
        display: none;
      }
      .tb__actions {
        order: 3;
        flex: 1 1 100%;
        flex-wrap: wrap;
        gap: var(--ar-space-2);
      }
      .tb__actions:empty {
        display: none;
      }
    }
    .tb__find {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      flex: none;
    }
    .tb__search {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-2);
      min-width: 220px;
      height: 34px;
      padding: 0 var(--ar-space-2h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-white);
      color: var(--ar-ink-500);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      cursor: pointer;
    }
    .tb__search:hover {
      border-color: var(--ar-line-300, var(--ar-line-200));
      color: var(--ar-ink-800);
    }
    .tb__search-text {
      flex: 1;
      text-align: left;
    }
    .tb__kbd {
      padding: 0 var(--ar-space-1h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-chip);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .tb__create-wrap {
      position: relative;
    }
    .tb__create {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      height: 34px;
      padding: 0 var(--ar-space-3);
      border: 0;
      border-radius: var(--ar-radius-control);
      background: var(--ar-primary);
      color: var(--ar-white);
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      cursor: pointer;
    }
    .tb__create-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      z-index: 1000;
      min-width: 200px;
      padding: var(--ar-space-1);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      background: var(--ar-white);
      box-shadow: var(--ar-shadow-card);
    }
    .tb__create-item {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      padding: var(--ar-space-1h) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      color: var(--ar-ink-800);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      text-decoration: none;
    }
    .tb__create-item:hover,
    .tb__create-item:focus-visible {
      background: var(--ar-bg-50, var(--ar-line-100));
    }
    /* A phone has the menu button and the sidebar's own search: keep the header to the title. */
    @include bp.small {
      .tb__search-text,
      .tb__kbd,
      .tb__create {
        display: none;
      }
      .tb__search {
        min-width: 0;
        width: 34px;
        justify-content: center;
        padding: 0;
      }
    }
    .tb__title-row {
      display: flex;
      align-items: center;
      min-width: 0;
    }
    .tb__crumb-name {
      font-weight: 600;
      color: var(--ar-ink-800);
    }
    .tb__breadcrumb {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-2);
      flex-wrap: wrap;
      min-width: 0;
    }
    .tb__crumb-group-wrap {
      position: relative;
      display: inline-flex;
      align-items: center;
    }
    /* Basic breadcrumb text link (expanded sidebar) */
    .tb__crumb-link {
      display: inline-flex;
      align-items: center;
      /* A tap target is at least 24px tall (WCAG 2.2). */
      min-height: 24px;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
      text-decoration: none;
      white-space: nowrap;
      transition: color var(--ar-ease);
    }
    .tb__crumb-link:hover,
    .tb__crumb-link:focus-visible {
      color: var(--ar-ink-900);
      text-decoration: underline;
      outline: none;
    }
    /* Separator chevron between breadcrumbs */
    .tb__crumb-sep {
      display: inline-flex;
      align-items: center;
      color: var(--ar-ink-400);
      flex-shrink: 0;
      user-select: none;
    }
    /* Interactive dropdown pill button (collapsed sidebar) */
    .tb__crumb-dropdown-btn {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      height: 28px;
      padding: 0 var(--ar-space-2) 0 var(--ar-space-2h);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
      background: var(--ar-bg-100, #f8fafc);
      border: 1px solid var(--ar-line-200, #e2e8f0);
      border-radius: var(--ar-radius-control, 6px);
      cursor: pointer;
      white-space: nowrap;
      transition:
        background var(--ar-ease),
        border-color var(--ar-ease),
        color var(--ar-ease),
        box-shadow var(--ar-ease);
    }
    .tb__crumb-dropdown-btn:hover,
    .tb__crumb-dropdown-btn:focus-visible {
      background: var(--ar-bg-200, #f1f5f9);
      border-color: var(--ar-line-300, #cbd5e1);
      color: var(--ar-ink-900);
      outline: none;
    }
    .tb__crumb-dropdown-btn--open {
      background: var(--ar-blue-50, #eff6ff);
      border-color: var(--ar-primary);
      color: var(--ar-primary);
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--ar-primary) 15%, transparent);
    }
    .tb__crumb-chev {
      color: var(--ar-ink-400);
      transition:
        transform var(--ar-ease),
        color var(--ar-ease);
    }
    .tb__crumb-dropdown-btn--open .tb__crumb-chev {
      transform: rotate(180deg);
      color: var(--ar-primary);
    }
    /* Floating popover dropdown menu */
    .tb__group-dropdown {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      z-index: var(--ar-z-modal);
      min-width: 210px;
      max-width: 300px;
      padding: var(--ar-space-1h);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control, 8px);
      box-shadow: var(--ar-shadow-pop, 0 10px 28px rgba(0, 0, 0, 0.14));
      display: flex;
      flex-direction: column;
      animation: tb-dropdown-in 0.15s ease-out;
    }
    @keyframes tb-dropdown-in {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .tb__group-dropdown-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--ar-space-1h) var(--ar-space-2) var(--ar-space-1h);
      margin-bottom: var(--ar-space-1);
      border-bottom: 1px solid var(--ar-line-100, #f1f5f9);
    }
    .tb__group-dropdown-title {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ar-ink-400);
    }
    .tb__group-dropdown-count {
      font: 500 var(--ar-fs-xs) var(--ar-font-mono, monospace);
      color: var(--ar-ink-400);
      background: var(--ar-bg-100);
      padding: 1px var(--ar-space-1h);
      border-radius: var(--ar-radius-xs);
    }
    .tb__group-dropdown-list {
      display: flex;
      flex-direction: column;
      gap: 1px;
      max-height: 280px;
      overflow-y: auto;
    }
    .tb__group-dropdown-item {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control, 6px);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
      text-decoration: none;
      transition:
        background var(--ar-ease),
        color var(--ar-ease);
    }
    .tb__group-dropdown-item:hover,
    .tb__group-dropdown-item:focus-visible {
      background: var(--ar-bg-100);
      color: var(--ar-ink-900);
      outline: none;
    }
    .tb__group-dropdown-item--active {
      background: var(--ar-blue-100, #eff6ff);
      color: var(--ar-primary);
      font-weight: 600;
    }
    .tb__group-dropdown-current {
      margin-left: auto;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-primary);
      background: rgba(59, 130, 246, 0.1);
      padding: 1px var(--ar-space-1h);
      border-radius: var(--ar-radius-xs);
      text-transform: uppercase;
    }
    /* The page title is the largest text on a screen: one step above the section titles (16px) and the body (13px). */
    .tb__title {
      margin: 0;
      font: 600 var(--ar-fs-xl) / 1.25 var(--ar-font-sans);
      letter-spacing: -0.02em;
      color: var(--ar-ink-900);
      white-space: nowrap;
    }
    /* Phones: a long title wraps instead of pushing the page sideways ("Create Bill of Materials" was 383px in a
       336px box and made the page scroll), and the subtitle, which repeats the menu, makes room for the content. */
    @include bp.small {
      .tb__title {
        white-space: normal;
        overflow-wrap: anywhere;
      }
      .tb__sub {
        display: none;
      }
    }
    /* Finger input: the breadcrumb links were 24px high. */
    @include bp.touch {
      .tb__crumb-link,
      .tb__crumb-dropdown-btn {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
      }
    }
    .tb__sub {
      margin: 1px 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tb__actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--ar-space-2h);
      flex-shrink: 0;
      max-width: 100%;
    }
  `,
})
export class ArTopbar {
  protected readonly drawer = inject(NavDrawer);
  private readonly subNav = inject(SubNavService);
  protected readonly underStrip = computed(() => (this.subNav.group()?.items.length ?? 0) > 0);
  protected readonly pageContext = inject(PageContextService);
  protected readonly branding = inject(BrandingStore);
  protected readonly i18n = inject(LanguageService);
  private readonly router = inject(Router, { optional: true });
  private readonly permissions = inject(PermissionService, { optional: true });
  private readonly plan = inject(PlanService, { optional: true });
  private readonly account = inject(CurrentUserService, { optional: true });
  private readonly injector = inject(Injector);
  private readonly cockpitOrigin = inject(CockpitOriginService);

  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);

  /** An optional explicit group heading override if the screen belongs to a custom parent group. */
  readonly group = input<string | null>(null);

  /** A short, screen-specific explanation shown from the help popover in the right-hand sidebar. */
  readonly help = input<string | null>(null);

  protected readonly groupMenuOpen = signal(false);
  protected readonly palette = inject(CommandPalette);
  protected readonly shortcut = shortcutLabel();
  protected readonly createOpen = signal(false);

  /** The "New …" actions this person may use: each shares the guards of the page it creates. */
  protected readonly createActions = computed(() => {
    if (!this.permissions || !this.plan || !this.account) return [];
    const items = NAV.flatMap((g) => g.items);
    return QUICK_ACTIONS.filter((a) => {
      const page = items.find((i) => i.route === a.requires);
      return !!page && canAccessNavItem(page, this.permissions!, this.plan!, this.account!);
    });
  });

  protected toggleCreate(event: Event): void {
    event.stopPropagation();
    this.createOpen.update((v) => !v);
  }

  /** Left sidebar collapsed state from shared NavDrawer */
  protected readonly sidebarCollapsed = this.drawer.collapsed;

  private readonly currentUrl = toSignal(
    this.router
      ? this.router.events.pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          map((e) => e.urlAfterRedirects),
        )
      : of(''),
    { initialValue: this.router?.url ?? '' },
  );

  protected readonly trail = computed(() =>
    resolveNavTrail(this.currentUrl() ?? '', this.title(), this.group()),
  );

  /** Set when this screen was opened from Customer 360, Vendor 360 or an open campaign: the crumbs that lead back to it. */
  protected readonly cockpitCrumb = computed(() => {
    const origin = this.cockpitOrigin.origin();
    if (!origin || !this.router || pathOf(this.currentUrl() ?? '') !== origin.targetPath)
      return null;
    const link = this.router.parseUrl(origin.cockpitUrl);
    if (origin.kind === 'campaign')
      return {
        link,
        name: origin.name,
        group: sectionTitle('Marketing'),
        groupRoute: '/campaigns',
        groupPage: 'Campaigns',
        cockpit: 'Campaign',
        backTitle: 'Back to the campaign',
      };
    return origin.kind === 'vendor'
      ? {
          link,
          name: origin.name,
          group: sectionTitle('Purchasing'),
          groupRoute: '/purchasing',
          groupPage: 'Purchasing',
          cockpit: 'Supplier overview',
          backTitle: 'Back to Vendor 360',
        }
      : {
          link,
          name: origin.name,
          group: 'Customers',
          groupRoute: '/contacts',
          groupPage: 'Contacts',
          cockpit: 'Customer overview',
          backTitle: 'Back to Customer 360',
        };
  });

  protected readonly groupHeading = computed(() => this.trail().groupHeading);
  protected readonly groupPrimaryRoute = computed(() => this.trail().groupPrimaryRoute);
  protected readonly siblingItems = computed(() => {
    const setupComplete = this.setupComplete();
    const raw = this.trail().siblingItems.filter((item) => visibleForSetup(item, setupComplete));
    if (!this.permissions || !this.plan || !this.account) return raw;
    return raw.filter((item) =>
      canAccessNavItem(item, this.permissions!, this.plan!, this.account!),
    );
  });
  /** Hides Get started among the siblings once setup is done. Looked up lazily: off the signed-in shell there is no checklist. */
  private setupComplete(): boolean {
    try {
      return this.injector.get(OnboardingStore).isComplete();
    } catch {
      return false;
    }
  }

  protected readonly parentItem = computed(() => this.trail().parentItem);
  /**
   * The group crumb links to the group's first page. On that page itself (Administration on /settings),
   * or when the next crumb already links there (Administration › Settings › Lead forms), the link would
   * go nowhere new, so it opens the group's page list instead.
   */
  protected readonly groupLinkLeadsNowhere = computed(() => {
    const target = this.groupPrimaryRoute();
    return target === pathOf(this.currentUrl() ?? '') || target === this.trail().parentItem?.route;
  });
  protected readonly activeItemRoute = computed(() => this.trail().activeItem?.route ?? null);

  constructor() {
    effect(() => {
      this.pageContext.setContext(this.title(), this.subtitle(), this.help());
    });
  }

  @HostListener('document:click')
  protected onDocumentClick(): void {
    if (this.groupMenuOpen()) {
      this.groupMenuOpen.set(false);
    }
    if (this.createOpen()) this.createOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.groupMenuOpen()) {
      this.groupMenuOpen.set(false);
    }
    if (this.createOpen()) this.createOpen.set(false);
  }

  protected toggleGroupMenu(event: Event): void {
    event.stopPropagation();
    this.groupMenuOpen.update((v) => !v);
  }

  protected closeGroupMenu(): void {
    this.groupMenuOpen.set(false);
  }
}
