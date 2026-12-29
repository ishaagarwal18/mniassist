import { Injectable, signal } from '@angular/core';

/** Open or close the command palette from anywhere (the sidebar's Ctrl K button, a shortcut). */
@Injectable({ providedIn: 'root' })
export class CommandPalette {
  readonly isOpen = signal(false);
  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }
}

/** "Ctrl K" on Windows and Linux, "⌘K" on a Mac, for the hint beside the search box. */
export function shortcutLabel(): string {
  const platform =
    typeof navigator === 'undefined' ? '' : navigator.platform || navigator.userAgent;
  return /mac|iphone|ipad/i.test(platform) ? '⌘K' : 'Ctrl K';
}
