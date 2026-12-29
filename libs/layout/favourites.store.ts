import { Injectable, signal } from '@angular/core';

/** Favourites are per person: two people sharing a browser keep their own. */
export function favouritesKey(userId: string | null): string {
  return `ar.sidebar.favourites.${userId ?? 'me'}`;
}

function read(userId: string | null): readonly string[] {
  try {
    const raw = localStorage.getItem(favouritesKey(userId));
    const list: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((r): r is string => typeof r === 'string') : [];
  } catch {
    return [];
  }
}

/** The pages this person starred, shared by the sidebar and the command palette. */
@Injectable({ providedIn: 'root' })
export class FavouritesStore {
  private readonly list = signal<readonly string[]>([]);
  private userId: string | null = null;
  readonly routes = this.list.asReadonly();

  /** The user id arrives after sign-in: read that person's stars when it does. */
  load(userId: string | null): void {
    this.userId = userId;
    this.list.set(read(userId));
  }

  has(route: string): boolean {
    return this.list().includes(route);
  }

  toggle(route: string): void {
    const now = this.list();
    const next = now.includes(route) ? now.filter((r) => r !== route) : [...now, route];
    this.list.set(next);
    try {
      localStorage.setItem(favouritesKey(this.userId), JSON.stringify(next));
    } catch {
      /* storage blocked: the star just won't be remembered */
    }
  }
}
