import { PermissionService } from '@abp/ng.core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { canAccessNavItem } from '@autoreach/core/auth/permission';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { PlanService } from '@autoreach/core/services/plan.service';
import { ArIcon } from '@autoreach/ui/icon';
import { PaletteEntry, QUICK_ACTIONS, rankEntries } from './command-palette.logic';
import { CommandPalette } from './command-palette.service';
import { NavDrawer } from './nav-drawer';
import { NAV, visibleForSetup } from './nav.model';
import { RecentsStore } from './recents.store';
import { FavouritesStore } from './favourites.store';
import { NAV_SECTIONS, WORK_CARD, sectionOfHeading } from './nav-sections';
import { NAV_DESCRIPTIONS } from './nav-descriptions';

interface Section {
  readonly title: string | null;
  /** More than one group in it: each group's pages are headed by the group's name. */
  readonly grouped?: boolean;
  /** One line under the title, and the colour of its icons (mega menu only). */
  readonly blurb?: string;
  readonly tone?: string;
  readonly entries: readonly PaletteEntry[];
  /** Index of its first entry in the one list the arrow keys walk. */
  readonly start: number;
}

/**
 * Ctrl K (⌘K on a Mac): type to jump to any page this person may open, or to start something new. With nothing typed it
 * lists the pages opened lately, the "new …" actions and every page. The same access checks as the sidebar apply, so a page
 * that is hidden there (no permission, plan, feature, area or host switch) is not offered here either.
 */
@Component({
  selector: 'ar-command-palette',
  imports: [ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './command-palette.scss',
  host: { '(document:keydown)': 'onGlobalKey($event)' },
  template: `
    @if (palette.isOpen()) {
      <div class="cp__backdrop" (mousedown)="palette.close()"></div>
      <div
        class="cp"
        [class.cp--mega]="!query().trim()"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="i18n.t('Command palette')"
        (mousedown)="$event.stopPropagation()"
      >
        <div class="cp__search">
          <ar-icon name="search" [size]="16" />
          <input
            #box
            class="cp__input"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            aria-controls="cp-list"
            aria-autocomplete="list"
            [attr.aria-expanded]="true"
            [attr.aria-activedescendant]="activeId()"
            [attr.aria-label]="i18n.t('Search pages and actions')"
            [placeholder]="i18n.t('Search pages and actions')"
            [value]="query()"
            (input)="onType($any($event.target).value)"
            (keydown)="onInputKey($event)"
          />
          <kbd class="cp__kbd">Esc</kbd>
        </div>
        <div
          class="cp__list"
          [class.cp__list--mega]="!query().trim()"
          id="cp-list"
          role="listbox"
          [attr.aria-label]="i18n.t('Results')"
        >
          @for (section of view().sections; track section.title ?? 'results') {
            <div class="cp__block" [attr.data-tone]="section.tone">
              @if (section.title) {
                <div class="cp__heading" role="presentation">
                  {{ i18n.t(section.title) }}
                  @if (section.blurb && !query().trim()) {
                    <span class="cp__blurb">{{ i18n.t(section.blurb) }}</span>
                  }
                </div>
              }
              @for (entry of section.entries; track entry.id; let i = $index) {
                @if (
                  section.grouped &&
                  !query().trim() &&
                  entry.heading !== section.title &&
                  (i === 0 || section.entries[i - 1].heading !== entry.heading)
                ) {
                  <div class="cp__sub" role="presentation">{{ i18n.t(entry.heading) }}</div>
                }
                <div class="cp__row">
                  <button
                    type="button"
                    role="option"
                    class="cp__opt"
                    [id]="'cp-opt-' + (section.start + i)"
                    [class.cp__opt--active]="section.start + i === active()"
                    [attr.aria-selected]="section.start + i === active()"
                    (mouseenter)="active.set(section.start + i)"
                    (click)="go(entry)"
                  >
                    <span class="cp__tile"><ar-icon [name]="entry.icon" [size]="16" /></span>
                    <span class="cp__text">
                      <span class="cp__label" translate="no">{{ i18n.t(entry.label) }}</span>
                      @if (entry.description && !query().trim()) {
                        <span class="cp__hint">{{ i18n.t(entry.description) }}</span>
                      }
                    </span>
                    @if (entry.kind !== 'create' && query().trim()) {
                      <span class="cp__where">{{ i18n.t(entry.heading) }}</span>
                    }
                  </button>
                  @if (entry.kind === 'page' && entry.route !== '/getting-started') {
                    <button
                      type="button"
                      class="cp__star"
                      [class.cp__star--on]="favs.has(entry.route)"
                      [attr.aria-pressed]="favs.has(entry.route)"
                      [attr.aria-label]="
                        i18n.t(
                          favs.has(entry.route)
                            ? 'Remove {0} from favourites'
                            : 'Add {0} to favourites',
                          i18n.t(entry.label)
                        )
                      "
                      (click)="favs.toggle(entry.route)"
                    >
                      <ar-icon name="star" [size]="13" />
                    </button>
                  }
                </div>
              }
            </div>
          } @empty {
            <div class="cp__empty">{{ i18n.t('Nothing matches') }} “{{ query().trim() }}”</div>
          }
        </div>
        <div class="cp__foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> {{ i18n.t('to move') }}</span>
          <span><kbd>Enter</kbd> {{ i18n.t('to open') }}</span>
          <span><kbd>Esc</kbd> {{ i18n.t('to close') }}</span>
        </div>
      </div>
    }
  `,
})
export class ArCommandPalette {
  protected readonly palette = inject(CommandPalette);
  protected readonly i18n = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);
  private readonly account = inject(CurrentUserService);
  private readonly plan = inject(PlanService);
  private readonly onboarding = inject(OnboardingStore);
  private readonly recents = inject(RecentsStore);
  protected readonly favs = inject(FavouritesStore);
  private readonly drawer = inject(NavDrawer);

  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');

  protected readonly query = signal('');
  protected readonly active = signal(0);
  private opener: HTMLElement | null = null;

  /** Every page this person may open, in menu order, each with the group it belongs to. */
  private readonly pages = computed<readonly PaletteEntry[]>(() => {
    this.account.permissionState();
    this.plan.plan();
    this.plan.features();
    this.account.isHost();
    const setupComplete = this.onboarding.hidden();
    return NAV.flatMap((group) =>
      group.items
        .filter(
          (item) =>
            visibleForSetup(item, setupComplete) &&
            canAccessNavItem(item, this.permissions, this.plan, this.account),
        )
        .map((item): PaletteEntry => ({
          id: `page:${item.route}`,
          label: item.label,
          heading: group.heading ?? 'Work',
          route: item.route,
          icon: item.icon,
          kind: 'page',
          description: NAV_DESCRIPTIONS[item.route],
        })),
    );
  });

  /** The "new …" actions this person may use: each shares the guards of the menu page it starts from. */
  private readonly actions = computed<readonly PaletteEntry[]>(() => {
    const open = new Set(this.pages().map((p) => p.route));
    return QUICK_ACTIONS.filter((a) => open.has(a.requires)).map((a): PaletteEntry => ({
      id: `create:${a.route}`,
      label: a.label,
      heading: 'Create',
      route: a.route,
      icon: a.icon,
      kind: 'create',
      keywords: a.keywords,
      description: a.description,
    }));
  });

  protected readonly view = computed<{
    sections: readonly Section[];
    flat: readonly PaletteEntry[];
  }>(() => {
    const pages = this.pages();
    const actions = this.actions();
    const terms = this.query();
    const translate = (t: string) => this.i18n.t(t);
    let sections: Omit<Section, 'start'>[];
    if (terms.trim()) {
      const found = rankEntries([...actions, ...pages], terms, translate, this.recents.routes());
      sections = found.length ? [{ title: null, entries: found.slice(0, 40) }] : [];
    } else {
      const byRoute = new Map(pages.map((p) => [p.route, p] as const));
      const recent = this.recents
        .routes()
        .map((r) => byRoute.get(r))
        .filter((p): p is PaletteEntry => !!p)
        .slice(0, 6);
      const blocks: Omit<Section, 'start'>[] = [];
      blocks.push(
        { title: 'Recent', blurb: 'Pages you opened lately', tone: 'ink', entries: recent },
        { title: 'Create', blurb: 'Start something new', tone: 'primary', entries: actions },
      );
      for (const card of [WORK_CARD, ...NAV_SECTIONS]) {
        const entries = pages.filter(
          (p) => (sectionOfHeading(p.heading)?.title ?? 'Work') === card.title,
        );
        blocks.push({
          title: card.title,
          blurb: card.blurb,
          tone: card.tone,
          grouped: new Set(entries.map((e) => e.heading)).size > 1,
          entries,
        });
      }
      sections = blocks.filter((b) => b.entries.length > 0);
    }
    let start = 0;
    const out: Section[] = sections.map((s) => {
      const section = { ...s, start };
      start += s.entries.length;
      return section;
    });
    return { sections: out, flat: out.flatMap((s) => s.entries) };
  });

  protected readonly activeId = computed(() =>
    this.view().flat.length ? `cp-opt-${this.active()}` : null,
  );

  constructor() {
    // On opening: remember what had focus, start clean, put the cursor in the box. On closing: give focus back.
    effect(() => {
      const open = this.palette.isOpen();
      untracked(() => {
        if (open) {
          this.opener =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
          this.query.set('');
          this.active.set(0);
          setTimeout(() => this.box()?.nativeElement.focus());
        } else if (this.opener) {
          this.opener.focus?.();
          this.opener = null;
        }
      });
    });

    // Keep the highlighted row in view while the arrows walk a long list.
    effect(() => {
      const id = this.activeId();
      if (!id) return;
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest' }));
    });
  }

  protected onGlobalKey(event: KeyboardEvent): void {
    if (
      event.key.toLowerCase() === 'k' &&
      (event.metaKey || event.ctrlKey) &&
      !event.altKey &&
      !event.shiftKey
    ) {
      event.preventDefault();
      this.palette.toggle();
    }
  }

  protected onType(value: string): void {
    this.query.set(value);
    this.active.set(0);
  }

  protected onInputKey(event: KeyboardEvent): void {
    const count = this.view().flat.length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (count) this.active.update((i) => (i + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count) this.active.update((i) => (i - 1 + count) % count);
        break;
      case 'Home':
        if (count && !this.query()) {
          event.preventDefault();
          this.active.set(0);
        }
        break;
      case 'Enter': {
        event.preventDefault();
        const entry = this.view().flat[this.active()];
        if (entry) this.go(entry);
        break;
      }
      case 'Escape':
        event.preventDefault();
        this.palette.close();
        break;
      case 'Tab':
        // The palette is one box and one list: Tab must not walk out behind it.
        event.preventDefault();
        break;
    }
  }

  protected go(entry: PaletteEntry): void {
    this.opener = null; // the page changes, so there is nothing to give focus back to
    this.palette.close();
    this.drawer.close();
    void this.router.navigateByUrl(entry.route);
  }
}
