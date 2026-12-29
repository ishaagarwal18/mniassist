import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { NAV } from './nav.model';
import {
  NOT_RECENT,
  itemForPath,
  parseRecents,
  pushRecent,
  recentsKey,
} from './command-palette.logic';

/**
 * The menu pages this person opened last, newest first, kept per person in this browser. A detail page (an order, a contact)
 * counts as its menu page, so "Sales orders" is remembered, not one order's address.
 */
@Injectable({ providedIn: 'root' })
export class RecentsStore {
  private readonly router = inject(Router);
  private readonly account = inject(CurrentUserService);
  private readonly items = NAV.flatMap((g) => g.items);

  private readonly list = signal<readonly string[]>([]);
  readonly routes = this.list.asReadonly();

  constructor() {
    // Load first: the landing page is added to this person's saved list below, before the effect has run.
    this.list.set(this.read(this.account.id()));

    // The user id arrives after sign-in; read that person's list when it does.
    effect(() => {
      const id = this.account.id();
      untracked(() => {
        // Pages opened before sign-in finished (the one the app landed on) join the saved list, newest last.
        const next = this.beforeSignIn.reduce((list, r) => pushRecent(list, r), [...this.read(id)]);
        this.beforeSignIn = [];
        this.list.set(next);
        if (id && next.length) this.save(id, next);
      });
    });

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.visit(e.urlAfterRedirects));

    // The page the app landed on was opened before this store existed (the shell builds it after sign-in).
    this.visit(this.router.url);
  }

  private visit(url: string): void {
    const item = itemForPath(this.items, url);
    if (!item || NOT_RECENT.includes(item.route)) return;
    const id = this.account.id();
    if (!id) {
      this.beforeSignIn.push(item.route); // no one to attach it to yet: kept until the id arrives
      return;
    }
    const next = pushRecent(this.list(), item.route);
    this.list.set(next);
    this.save(id, next);
  }

  private beforeSignIn: string[] = [];

  private save(id: string, list: readonly string[]): void {
    try {
      localStorage.setItem(recentsKey(id), JSON.stringify(list));
    } catch {
      /* storage blocked: the list just won't be remembered */
    }
  }

  private read(id: string | null): readonly string[] {
    try {
      return parseRecents(localStorage.getItem(recentsKey(id)));
    } catch {
      return [];
    }
  }
}
