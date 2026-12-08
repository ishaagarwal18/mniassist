import { Injectable, signal } from '@angular/core';

/**
 * On a phone the sidebar is a drawer: hidden until the header's menu button opens it,
 * closed again by choosing a page or tapping outside it. Wider screens ignore this and
 * keep the sidebar beside the page.
 */
export const PHONE_MAX_WIDTH = 720;
export const COLLAPSED_KEY = 'ar.sidebar.collapsed';

/** At or below this width (tablets) the sidebar starts folded to icons, unless the person chose otherwise. */
export const TABLET_MAX_WIDTH = 1024;

/**
 * Folded or not: the person's saved choice, else folded on tablet widths, where the full 225px sidebar
 * squeezed pages like Contacts until their cards and grid columns were cut off.
 */
export function readSidebarCollapsed(
  width: number = typeof window === 'undefined' ? Infinity : window.innerWidth,
): boolean {
  try {
    const saved = localStorage.getItem(COLLAPSED_KEY);
    if (saved !== null) return saved === '1';
  } catch {
    /* storage blocked: fall through to the width default */
  }
  return width > PHONE_MAX_WIDTH && width <= TABLET_MAX_WIDTH;
}

@Injectable({ providedIn: 'root' })
export class NavDrawer {
  /** Mobile drawer open state */
  readonly open = signal(false);

  /** Left sidebar collapsed (icons-only) state, shared across sidebar and topbar */
  readonly collapsed = signal(readSidebarCollapsed());

  toggle(): void {
    this.open.update((v) => !v);
  }

  close(): void {
    this.open.set(false);
  }

  toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
    try {
      localStorage.setItem(COLLAPSED_KEY, this.collapsed() ? '1' : '0');
    } catch {
      /* storage blocked */
    }
  }

  setCollapsed(val: boolean): void {
    this.collapsed.set(val);
    try {
      localStorage.setItem(COLLAPSED_KEY, val ? '1' : '0');
    } catch {
      /* storage blocked */
    }
  }
}
