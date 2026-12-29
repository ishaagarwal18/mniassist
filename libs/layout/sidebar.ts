import { NgTemplateOutlet } from '@angular/common';
import { MyPictureStore } from '@autoreach/core/services/my-picture.store';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { PermissionService } from '@abp/ng.core';
import { HUB_ROUTE, NAV, NavGroup, NavItem, visibleForSetup } from './nav.model';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { ArAvatar } from '@autoreach/ui/avatar';
import { ArIcon } from '@autoreach/ui/icon';
import { NAV_SECTIONS, NavSection } from './nav-sections';
import { RecentsStore } from './recents.store';
import { FavouritesStore } from './favourites.store';
import { ArBrand } from './brand';
import { NavDrawer, readSidebarCollapsed } from './nav-drawer';
import { ArAppearanceSettings } from './appearance-settings';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { OpsService } from '@autoreach/core/services/ops.service';
import { InboxService } from '@autoreach/core/services/inbox.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { BrandingStore } from '@autoreach/core/services/branding.store';
import { PwaService } from '@autoreach/core/services/pwa.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { canAccessNavItem } from '@autoreach/core/auth/permission';

const COLLAPSED_KEY = 'ar.sidebar.collapsed';
/** The group of starred pages; not in NAV. */
const FAVOURITES = 'Favourites';
/** The shell-drawer breakpoint in src/styles/_breakpoints.scss: keep the two in step. */
const DRAWER_QUERY = '(max-width: 959px), (max-height: 500px) and (max-width: 1024px)';
const OPEN_KEY = 'ar.sidebar.sections';
/** How many recent, un-starred pages the Pinned & recent block adds. */
const RECENT_SHOWN = 3;

interface SidebarSection extends NavSection {
  readonly items: readonly NavItem[];
}

interface PinnedItem {
  readonly item: NavItem;
  readonly kind: 'pinned' | 'recent';
}

function readOpenSections(): ReadonlySet<string> {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]');
    return new Set(
      Array.isArray(list) ? list.filter((t): t is string => typeof t === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function readCollapsed(): boolean {
  return readSidebarCollapsed();
}

@Component({
  selector: 'ar-sidebar',
  imports: [NgTemplateOutlet, RouterLink, ArIcon, ArAvatar, ArBrand, ArAppearanceSettings],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.sb--collapsed]': 'collapsed()',
    '[class.sb--open]': 'drawer.open()',
  },
  template: `
    <div class="sb__top">
      <div class="sb__brand">
        <ar-brand
          class="sb__logo"
          onDark
          size="sm"
          destination="/home"
          [iconOnly]="collapsed()"
          [logoSrc]="branding.logoDataUrl()"
        />
        <button
          class="sb__collapse"
          type="button"
          [attr.aria-label]="i18n.t(collapsed() ? 'Expand navigation' : 'Collapse navigation')"
          [attr.aria-expanded]="!collapsed()"
          (click)="toggleCollapsed()"
        >
          <ar-icon name="chevron" [size]="14" />
        </button>
      </div>
    </div>

    <ng-template #itemRow let-item let-tag="tag">
      <!-- One item is lit: the one whose route is the longest match for the page,
           so /settings/support-access lights Support access, not Settings too,
           and a sub-page (/enquiries/pipelines, /inbox?c=…) keeps its parent lit. -->
      <div class="sb__row">
        <a
          class="sb__item"
          [class.sb__item--ai]="item.ai"
          [class.sb__item--on]="item.route === active()"
          [attr.aria-current]="item.route === active() ? 'page' : null"
          [routerLink]="item.route"
          [attr.aria-label]="collapsed() ? i18n.t(item.label) : null"
          (mouseenter)="showMenuTooltip($event, item.label)"
          (mouseleave)="hideMenuTooltip()"
          (focus)="showMenuTooltip($event, item.label)"
          (blur)="hideMenuTooltip()"
          (keydown.escape)="hideMenuTooltip()"
          (click)="hideMenuTooltip(); drawer.close()"
        >
          <span class="sb__bar" aria-hidden="true"></span>
          <ar-icon [name]="item.icon" [size]="16" />
          <span class="sb__label">{{ i18n.t(item.label) }}</span>
          @if (badgeFor(item.badge); as n) {
            <span class="sb__badge">{{ n }}</span>
          }
          @if (tag === 'recent') {
            <ar-icon class="sb__recent" name="clock" [size]="12" />
          }
        </a>
        @if (!collapsed() && item.route !== '/getting-started') {
          <button
            type="button"
            class="sb__star"
            [class.sb__star--on]="isFavourite(item)"
            [attr.aria-pressed]="isFavourite(item)"
            [attr.aria-label]="
              i18n.t(
                isFavourite(item) ? 'Remove {0} from favourites' : 'Add {0} to favourites',
                i18n.t(item.label)
              )
            "
            [title]="i18n.t(isFavourite(item) ? 'Remove from favourites' : 'Add to favourites')"
            (click)="toggleFavourite(item)"
          >
            <ar-icon name="star" [size]="13" />
          </button>
        }
      </div>
    </ng-template>

    <ng-template #sectionRow let-section>
      <div class="sb__section" [class.sb__section--active]="sectionHasActive(section)">
        <button
          type="button"
          class="sb__item sb__item--group"
          [class.sb__item--on]="sectionHasActive(section) && (collapsed() || !isOpen(section))"
          [attr.aria-expanded]="collapsed() ? null : isOpen(section)"
          [attr.aria-controls]="collapsed() ? null : 'sb-sec-' + section.title"
          [attr.aria-label]="collapsed() ? i18n.t(section.title) : null"
          (mouseenter)="showMenuTooltip($event, section.title)"
          (mouseleave)="hideMenuTooltip()"
          (focus)="showMenuTooltip($event, section.title)"
          (blur)="hideMenuTooltip()"
          (click)="clickSection(section)"
        >
          <span class="sb__bar" aria-hidden="true"></span>
          <ar-icon [name]="section.icon" [size]="16" />
          <span class="sb__label">{{ i18n.t(section.title) }}</span>
          <span class="sb__count">{{ section.items.length }}</span>
          <!-- A wrapper: the icon sets its own display, so only a wrapper can be hidden in the icons-only sidebar. -->
          <span class="sb__chev" [class.sb__chev--open]="isOpen(section)" aria-hidden="true">
            <ar-icon name="chevdown" [size]="13" />
          </span>
        </button>
        @if (!collapsed() && isOpen(section)) {
          <div class="sb__sub" [id]="'sb-sec-' + section.title">
            @for (item of section.items; track item.route) {
              <ng-container *ngTemplateOutlet="subRow; context: { $implicit: item }" />
            }
          </div>
        }
      </div>
    </ng-template>

    <ng-template #subRow let-item>
      <div class="sb__row sb__row--sub">
        <a
          class="sb__sublink"
          [class.sb__sublink--on]="item.route === active()"
          [attr.aria-current]="item.route === active() ? 'page' : null"
          [routerLink]="item.route"
          (click)="drawer.close()"
        >
          <ar-icon [name]="item.icon" [size]="14" />
          <span class="sb__sublabel">{{ i18n.t(item.label) }}</span>
        </a>
        @if (item.route !== '/getting-started') {
          <button
            type="button"
            class="sb__star"
            [class.sb__star--on]="isFavourite(item)"
            [attr.aria-pressed]="isFavourite(item)"
            [attr.aria-label]="
              i18n.t(
                isFavourite(item) ? 'Remove {0} from favourites' : 'Add {0} to favourites',
                i18n.t(item.label)
              )
            "
            [title]="i18n.t(isFavourite(item) ? 'Remove from favourites' : 'Add to favourites')"
            (click)="toggleFavourite(item)"
          >
            <ar-icon name="star" [size]="13" />
          </button>
        }
      </div>
    </ng-template>

    <nav class="sb__nav" aria-label="Main" (scroll)="hideMenuTooltip()">
      @if (workItems().length > 0) {
        <div class="sb__group">
          @if (!collapsed()) {
            <p class="sb__heading sb__heading--static">
              <span class="sb__heading-text">{{ i18n.t('Work') }}</span>
            </p>
          }
          <div class="sb__group-items">
            @for (item of workItems(); track item.route) {
              <ng-container *ngTemplateOutlet="itemRow; context: { $implicit: item }" />
            }
          </div>
        </div>
      }
      @if (!collapsed() && pinned().length > 0) {
        <div class="sb__group">
          <p class="sb__heading sb__heading--static">
            <span class="sb__heading-text">{{ i18n.t('Pinned & recent') }}</span>
          </p>
          <div class="sb__group-items">
            @for (p of pinned(); track p.item.route) {
              <ng-container
                *ngTemplateOutlet="itemRow; context: { $implicit: p.item, tag: p.kind }"
              />
            }
          </div>
        </div>
      }
      @if (workflowSections().length > 0) {
        <div class="sb__group">
          @if (!collapsed()) {
            <p class="sb__heading sb__heading--static">
              <span class="sb__heading-text">{{ i18n.t('Workflows') }}</span>
            </p>
          }
          @for (section of workflowSections(); track section.title) {
            @if (section.items.length === 1) {
              <ng-container *ngTemplateOutlet="itemRow; context: { $implicit: section.items[0] }" />
            } @else {
              <ng-container *ngTemplateOutlet="sectionRow; context: { $implicit: section }" />
            }
          }
        </div>
      }
      @if (bottomSections().length > 0) {
        <div class="sb__group sb__group--bottom">
          @for (section of bottomSections(); track section.title) {
            @if (section.items.length === 1) {
              <ng-container *ngTemplateOutlet="itemRow; context: { $implicit: section.items[0] }" />
            } @else {
              <ng-container *ngTemplateOutlet="sectionRow; context: { $implicit: section }" />
            }
          }
        </div>
      }
    </nav>

    <div #menuTooltip class="sb__tooltip" popover="manual" aria-hidden="true"></div>

    <div class="sb__foot">
      @if (menuOpen()) {
        <div class="sb__menu" role="menu">
          <a class="sb__menu-item" routerLink="/settings/profile" role="menuitem" (click)="close()">
            <ar-icon name="user" [size]="15" /> {{ i18n.t('Your profile') }}
          </a>
          @if (pwa.canInstall()) {
            <button
              class="sb__menu-item"
              type="button"
              role="menuitem"
              (click)="installApp($event)"
            >
              <ar-icon name="download" [size]="15" /> {{ i18n.t('Install app') }}
            </button>
          }
          <button class="sb__menu-item" type="button" role="menuitem" (click)="signOut()">
            <ar-icon name="link" [size]="15" /> {{ i18n.t('Sign out') }}
          </button>
          <div class="sb__menu-lang" (click)="$event.stopPropagation()">
            <ar-appearance-settings />
          </div>
        </div>
      }
      <button
        class="sb__user"
        type="button"
        [class.sb__user--open]="menuOpen()"
        [attr.aria-expanded]="menuOpen()"
        (click)="toggleMenu($event)"
      >
        <ar-avatar [name]="account.fullName()" [src]="picture.dataUrl()" tone="teal" [size]="26" />
        <span class="sb__user-text">
          <span class="sb__user-name">{{ account.fullName() }}</span>
          <span class="sb__user-role">{{ account.primaryRole() }}</span>
        </span>
        <ar-icon class="sb__user-chev" name="chevdown" [size]="15" />
      </button>
    </div>
  `,
  styleUrls: ['./sidebar.scss', './sidebar-sections.scss'],
})
export class ArSidebar {
  protected readonly drawer = inject(NavDrawer);
  protected readonly i18n = inject(LanguageService);
  private readonly inbox = inject(InboxService);
  private readonly ops = inject(OpsService);
  private readonly permissions = inject(PermissionService);
  protected readonly account = inject(CurrentUserService);
  protected readonly picture = inject(MyPictureStore);
  protected readonly branding = inject(BrandingStore);
  protected readonly pwa = inject(PwaService);
  protected readonly plan = inject(PlanService);
  private readonly onboarding = inject(OnboardingStore);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);

  constructor() {
    // The user id arrives after sign-in config loads; read that person's stars when it does.
    effect(() => {
      const id = this.account.id();
      untracked(() => {
        this.favs.load(id);
      });
      // The picture is per person too: load it once someone is signed in.
      if (id) untracked(() => this.picture.ensureLoaded());
    });

    // Moving into another section opens it and folds the rest, so the current page is always in view.
    effect(() => {
      const open = this.sections().find((sec) => this.sectionHasActive(sec));
      if (open && !untracked(() => this.openTitles()).has(open.title)) {
        untracked(() => this.setOpen(new Set([open.title])));
      }
    });
  }

  /** A section as the sidebar draws it: the pages of the groups it gathers that this person may open. */
  protected readonly sections = computed<readonly SidebarSection[]>(() => {
    const groups = this.nav().filter((g) => g.heading && g.heading !== FAVOURITES);
    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: groups.filter((g) => section.headings.includes(g.heading!)).flatMap((g) => g.items),
    })).filter((section) => section.items.length > 0);
  });
  protected readonly workflowSections = computed(() => this.sections().filter((s) => !s.bottom));
  protected readonly bottomSections = computed(() => this.sections().filter((s) => s.bottom));

  /** Get started, Home, Tasks, Meetings: the top of the menu, above the departments. */
  protected readonly workItems = computed<readonly NavItem[]>(
    () => this.nav().find((g) => !g.heading)?.items ?? [],
  );

  /** Starred pages, then the last pages opened that are not starred (at most {@link RECENT_SHOWN}). */
  protected readonly pinned = computed<readonly PinnedItem[]>(() => {
    const byRoute = new Map(
      this.allowed()
        .flatMap((g) => g.items)
        .map((i) => [i.route, i] as const),
    );
    const starred = this.favouriteRoutes()
      .map((r) => byRoute.get(r))
      .filter((i): i is NavItem => Boolean(i))
      .map((item) => ({ item, kind: 'pinned' as const }));
    const taken = new Set(starred.map((p) => p.item.route));
    const recent = this.recents
      .routes()
      .filter((r) => !taken.has(r))
      .map((r) => byRoute.get(r))
      .filter((i): i is NavItem => Boolean(i))
      .slice(0, RECENT_SHOWN)
      .map((item) => ({ item, kind: 'recent' as const }));
    return [...starred, ...recent];
  });

  private readonly recents = inject(RecentsStore);

  /** Sections the person opened; the one holding the current page opens by itself. */
  private readonly openTitles = signal<ReadonlySet<string>>(readOpenSections());
  protected isOpen(section: NavSection): boolean {
    return this.openTitles().has(section.title);
  }

  protected sectionHasActive(section: SidebarSection): boolean {
    const current = this.active();
    return Boolean(current && section.items.some((i) => i.route === current));
  }

  protected clickSection(section: SidebarSection): void {
    this.hideMenuTooltip();
    if (this.collapsed()) {
      // The rail has no room for a list: open the first page; the breadcrumb lists the rest.
      this.drawer.close();
      if (!this.sectionHasActive(section) && section.items[0]) {
        void this.router.navigateByUrl(section.items[0].route);
      }
      return;
    }
    const next = new Set(this.openTitles());
    if (!next.delete(section.title)) next.add(section.title);
    this.setOpen(next);
  }

  private setOpen(next: ReadonlySet<string>): void {
    this.openTitles.set(next);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify([...next]));
    } catch {
      /* storage blocked: the open sections just won't be remembered */
    }
  }

  /** Icons-only mode, remembered per browser and shared with topbar breadcrumbs. */
  protected readonly collapsed = computed(() => this.drawer.collapsed() && !this.drawerMode());

  /**
   * True while the sidebar is the off-canvas drawer (same query as the shell-drawer breakpoint). A drawer is always full
   * width, so the icons-only setting (also on by default for tablets) must not apply: sections need their counts and to open.
   */
  private readonly drawerMode = (() => {
    const mq =
      typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(DRAWER_QUERY) : null;
    const state = signal(mq?.matches ?? false);
    if (mq) {
      const onChange = (e: MediaQueryListEvent) => state.set(e.matches);
      mq.addEventListener('change', onChange);
      inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', onChange));
    }
    return state;
  })();
  private readonly menuTooltip = viewChild<ElementRef<HTMLElement>>('menuTooltip');

  protected showMenuTooltip(event: Event, label: string): void {
    const tooltip = this.menuTooltip()?.nativeElement;
    const anchor = event.currentTarget;
    if (!this.collapsed() || !tooltip || !(anchor instanceof HTMLElement)) return;

    const bounds = anchor.getBoundingClientRect();
    tooltip.textContent = this.i18n.t(label);
    tooltip.style.left = `${bounds.right + 10}px`;
    tooltip.style.top = `${bounds.top + bounds.height / 2}px`;
    tooltip.showPopover();
  }

  protected hideMenuTooltip(): void {
    this.menuTooltip()?.nativeElement.hidePopover();
  }

  protected toggleCollapsed(): void {
    this.hideMenuTooltip();
    this.drawer.toggleCollapsed();
  }

  protected async installApp(event: Event): Promise<void> {
    event.stopPropagation();
    this.menuOpen.set(false);
    await this.pwa.promptInstall();
  }

  protected toggleMenu(event: Event): void {
    event.stopPropagation();
    this.menuOpen.update((v) => !v);
  }
  protected close(): void {
    this.menuOpen.set(false);
    this.drawer.close();
  }
  protected signOut(): void {
    this.menuOpen.set(false);
    this.account.logout();
  }

  @HostListener('document:click')
  protected onDocumentClick(): void {
    if (this.menuOpen()) this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.menuOpen()) this.menuOpen.set(false);
  }

  /**
   * Every page this person may open, by group, filtered reactively by role permissions,
   * workspace plan and features. Includes the pages reached from hubs that can be starred.
   */
  private readonly allowed = computed<readonly NavGroup[]>(() => {
    this.account.permissionState();
    this.plan.plan();
    this.plan.features();
    this.account.isHost();

    const setupComplete = this.onboarding.hidden();

    return NAV.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !item.top &&
          visibleForSetup(item, setupComplete) &&
          canAccessNavItem(item, this.permissions, this.plan, this.account),
      ),
    })).filter((group) => group.items.length > 0);
  });

  /** Starred pages, in the order they were starred; per user and per browser. */
  private readonly favs = inject(FavouritesStore);
  private readonly favouriteRoutes = this.favs.routes;

  /** The sidebar: favourites first, then day-to-day work in the chosen areas. */
  protected readonly nav = computed(() => this.buildNav());

  /** Set-up and report pages live on their hubs, not here. */
  private buildNav(): readonly NavGroup[] {
    const allowed = this.allowed();
    const byRoute = new Map(allowed.flatMap((g) => g.items).map((i) => [i.route, i] as const));
    const favourites = this.favouriteRoutes()
      .map((r) => byRoute.get(r))
      .filter((i): i is NavItem => Boolean(i));
    const all = allowed
      .map((group) => ({ ...group, items: group.items.filter((i) => !this.offSidebar(i)) }))
      .filter((group) => group.items.length > 0);
    const daily = all;
    if (favourites.length === 0) return daily;
    const fav: NavGroup = { heading: FAVOURITES, items: favourites };
    // After the heading-less top (Home, Tasks…), before the departments.
    return daily[0] && !daily[0].heading ? [daily[0], fav, ...daily.slice(1)] : [fav, ...daily];
  }

  /** Kept on its hub page (Settings, All reports) rather than in the sidebar. */
  private offSidebar(item: NavItem): boolean {
    return !!item.menu && !(item.hostSidebar && this.account.isHost());
  }

  protected isFavourite(item: NavItem): boolean {
    return this.favouriteRoutes().includes(item.route);
  }

  protected toggleFavourite(item: NavItem): void {
    this.favs.toggle(item.route);
  }

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /**
   * The route of the item to light: the longest nav route the current path starts with. A page
   * kept off the sidebar lights its hub (Settings, All reports), unless it is starred.
   */
  protected readonly active = computed(() => {
    const path = (this.url() ?? '').split(/[?#;]/)[0];
    let best: NavItem | null = null;
    for (const group of this.allowed()) {
      for (const item of group.items) {
        const { route } = item;
        if (
          (path === route || path.startsWith(route + '/')) &&
          route.length > (best?.route.length ?? -1)
        ) {
          best = item;
        }
      }
    }
    if (!best) return '';
    if (best.menu && this.offSidebar(best) && !this.favouriteRoutes().includes(best.route)) {
      return HUB_ROUTE[best.menu];
    }
    return best.route;
  });

  protected badgeFor(kind: 'inbox' | 'enquiries' | 'alerts' | undefined): number | null {
    if (kind === 'inbox') return this.inbox.unassignedCount() ?? null;
    // No cheap open-enquiry count exists yet; a fixed number here was wrong for every workspace.
    if (kind === 'enquiries') return null;

    // Unread notifications, not unread criticals. A badge that only counts the worst
    // alerts teaches people that a badge of zero means nothing is waiting.
    if (kind === 'alerts') return this.ops.unreadCount() || null;

    return null;
  }
}
