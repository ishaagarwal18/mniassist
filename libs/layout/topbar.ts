import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, of } from 'rxjs';
import { ArIcon } from '@autoreach/ui/icon';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { PageContextService } from './page-context.service';
import { resolveNavTrail } from './nav-trail.logic';
import { sectionTitle } from './nav-sections';
import { CockpitOriginService } from './cockpit-origin.service';
import { pathOf } from './cockpit-origin.logic';

/**
 * Every screen's header: displays responsive breadcrumbs (e.g. "Customers -> Contacts").
 * Shows basic, clean breadcrumbs when the sidebar is expanded;
 * transforms into an interactive dropdown switcher when the sidebar is collapsed.
 */
@Component({
  selector: 'ar-topbar',
  imports: [ArIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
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
                <a
                  class="tb__crumb-link"
                  [routerLink]="groupPrimaryRoute()"
                  [title]="i18n.t('Go to {0}', i18n.t(g))"
                >
                  {{ i18n.t(g) }}
                </a>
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
      .tb__util-btn {
        display: grid;
        /* On the title's line, right after it (the title's auto margin pushes it right). */
        order: -2;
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
      .tb__crumb-link {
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
  protected readonly pageContext = inject(PageContextService);
  protected readonly i18n = inject(LanguageService);
  private readonly router = inject(Router, { optional: true });
  private readonly cockpitOrigin = inject(CockpitOriginService);

  readonly title = input.required<string>();
  readonly subtitle = input<string | null>(null);

  /** An optional explicit group heading override if the screen belongs to a custom parent group. */
  readonly group = input<string | null>(null);

  /** A short, screen-specific explanation shown from the help popover in the right-hand sidebar. */
  readonly help = input<string | null>(null);

  /** Left sidebar collapsed state from shared NavDrawer */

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
  protected readonly parentItem = computed(() => this.trail().parentItem);

  constructor() {
    effect(() => {
      this.pageContext.setContext(this.title(), this.subtitle(), this.help());
    });
  }
}
