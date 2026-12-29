import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { PermissionService } from '@abp/ng.core';
import { ArIcon } from '@autoreach/ui/icon';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { PlanService } from '@autoreach/core/services/plan.service';
import { canAccessNavItem } from '@autoreach/core/auth/permission';
import { pathOf } from './cockpit-origin.logic';
import { NavDrawer } from './nav-drawer';
import { visibleForSetup } from './nav.model';
import { resolveNavTrail } from './nav-trail.logic';
import { PageContextService } from './page-context.service';

/**
 * Beside the header search: the section the page belongs to, as a button that lists the section's
 * pages. It shows when the sidebar is collapsed (the pages are not listed there), and on the
 * section's first page, where a link to it would lead nowhere new.
 */
@Component({
  selector: 'ar-group-switcher',
  imports: [ArIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown(); as g) {
      <button
        type="button"
        class="gs__btn"
        [class.gs__btn--open]="open()"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="i18n.t('Browse pages in {0}', i18n.t(g))"
        [title]="i18n.t('Browse pages in {0}', i18n.t(g))"
        (click)="toggle($event)"
      >
        <span class="gs__text">{{ i18n.t(g) }}</span>
        <ar-icon class="gs__chev" name="chevdown" [size]="11" />
      </button>
      @if (open()) {
        <div class="gs__menu" role="menu" (click)="$event.stopPropagation()">
          <div class="gs__head">
            <span class="gs__title">{{ i18n.t(g) }}</span>
            <span class="gs__count">{{ i18n.t('{0} pages', siblings().length) }}</span>
          </div>
          <div class="gs__list">
            @for (item of siblings(); track item.route) {
              <a
                class="gs__item"
                [class.gs__item--active]="item.route === activeRoute()"
                [routerLink]="item.route"
                role="menuitem"
                (click)="open.set(false)"
              >
                <ar-icon [name]="item.icon" [size]="15" />
                <span class="gs__label">{{ i18n.t(item.label) }}</span>
                @if (item.route === activeRoute()) {
                  <span class="gs__current">{{ i18n.t('Current') }}</span>
                }
              </a>
            }
          </div>
        </div>
      }
    }
  `,
  styleUrl: './group-switcher.scss',
})
export class ArGroupSwitcher {
  protected readonly i18n = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly drawer = inject(NavDrawer);
  private readonly page = inject(PageContextService);
  private readonly permissions = inject(PermissionService);
  private readonly plan = inject(PlanService);
  private readonly account = inject(CurrentUserService);
  private readonly onboarding = inject(OnboardingStore);

  protected readonly open = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  private readonly trail = computed(() => resolveNavTrail(this.url() ?? '', this.page.title()));

  protected readonly siblings = computed(() => {
    const setupComplete = this.onboarding.isComplete();
    return this.trail().siblingItems.filter(
      (item) =>
        visibleForSetup(item, setupComplete) &&
        canAccessNavItem(item, this.permissions, this.plan, this.account),
    );
  });

  protected readonly activeRoute = computed(() => this.trail().activeItem?.route ?? null);

  /** The section name to show, or null when the breadcrumb link does the job. */
  protected readonly shown = computed(() => {
    const t = this.trail();
    const heading = t.groupHeading;
    if (!heading || this.siblings().length === 0) return null;
    if (heading.toLowerCase() === this.page.title().toLowerCase()) return null;
    const leadsNowhere =
      t.groupPrimaryRoute === pathOf(this.url() ?? '') ||
      t.groupPrimaryRoute === t.parentItem?.route;
    return this.drawer.collapsed() || leadsNowhere ? heading : null;
  });

  protected toggle(event: Event): void {
    event.stopPropagation();
    this.open.update((v) => !v);
  }

  @HostListener('document:click')
  protected onDocumentClick(): void {
    if (this.open()) this.open.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.open.set(false);
  }
}
