import { PickListStore } from '@autoreach/core/pick-lists/pick-list.store';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ArSidebar } from './sidebar';
import { ArCommandPalette } from './command-palette';
import { ArRightSidebar } from './right-sidebar';
import { NavDrawer } from './nav-drawer';
import { PageContextService } from './page-context.service';
import { ArSoftphoneBar } from './softphone-bar';
import { ArPhoneCallBar } from './phone-call-bar';
import { ArWhatsAppCallBar } from './whatsapp-call-bar';
import { ArToastHost } from './toast-host';
import { ArConfirmHost } from './confirm-host';
import { ArIcon } from '@autoreach/ui/icon';
import { AgencyActingStore } from '@autoreach/core/services/agency-acting.store';
import { PwaService } from '@autoreach/core/services/pwa.service';
import { CurrencyStore } from '@autoreach/core/services/currency.store';
import { AccountSwitcher } from '@autoreach/core/auth/account-switch';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { checkOnLeave } from '@autoreach/ui/form-validation';
import { ArScreenTip } from './screen-tip';
import { ArSubNav } from './sub-nav';

@Component({
  selector: 'ar-app-shell',
  imports: [
    RouterOutlet,
    ArScreenTip,
    ArSidebar,
    ArCommandPalette,
    ArSubNav,
    ArRightSidebar,
    ArSoftphoneBar,
    ArPhoneCallBar,
    ArWhatsAppCallBar,
    ArToastHost,
    ArConfirmHost,
    ArIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <ar-sidebar />
    @if (drawer.open()) {
      <button
        type="button"
        class="shell__scrim"
        aria-label="Close the menu"
        (click)="drawer.close()"
      ></button>
    }
    <main id="main-content" tabindex="-1" class="shell__main">
      @if (!pwa.isOnline()) {
        <div class="shell__banner shell__banner--offline" role="status">
          <ar-icon name="alert" [size]="14" />
          <span>You are currently offline. Running with cached data.</span>
        </div>
      }
      @if (pwa.hasUpdate()) {
        <div class="shell__banner shell__banner--update" role="status">
          <ar-icon name="refresh" [size]="14" />
          <span>A new version of MNI Assist is available.</span>
          <button type="button" (click)="pwa.applyUpdate()">Update now</button>
        </div>
      }
      @if (switcher.actingAs(); as a) {
        <div class="shell__acting" role="status">
          <span>
            You are <strong>{{ user.fullName() }}</strong>
            @if (user.tenantName()) {
              in {{ user.tenantName() }}
            }
            — signed in as {{ a.userName }}. Everything you do is recorded as theirs, with your name
            beside it.
          </span>
          <button type="button" [disabled]="returning()" (click)="returnToSelf()">
            {{ returning() ? 'Returning…' : 'Return to your account' }}
          </button>
        </div>
      }
      @if (acting.session(); as s) {
        <div class="shell__acting" role="status">
          <span>
            Viewing <strong>{{ s.clientDisplayName }}</strong> as their agency — read-only
          </span>
          <button type="button" (click)="exit()">Exit client view</button>
        </div>
      }
      <ar-sub-nav />
      @defer (on idle) {
        <ar-screen-tip />
      }
      <div class="shell__content"><router-outlet /></div>
    </main>
    <ar-right-sidebar />
    <ar-command-palette />
    @if (pageContext.drawerOpen()) {
      <button
        type="button"
        class="shell__scrim"
        aria-label="Close utilities menu"
        (click)="pageContext.closeDrawer()"
      ></button>
    }
    @defer (on idle) {
      <div class="shell__callbars">
        <ar-softphone-bar />
        <ar-whatsapp-call-bar />
        <ar-phone-call-bar />
      </div>
    }
    @defer (when toasts.hasMessages()) {
      <ar-toast-host />
    }
    @defer (when dialogs.current()) {
      <ar-confirm-host />
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      height: 100vh;
      /* The visible height: on a phone 100vh counts the area under the address bar and the keyboard, which pushed the
         bottom of a full-height page (an inbox composer) out of view. Browsers without dvh keep the line above. */
      height: 100dvh;
      overflow: hidden;
      background: var(--ar-bg-100);
    }
    /* One dock for the three call bars: along the bottom edge, left of the rail, stacked so they never overlap. */
    .shell__callbars {
      position: fixed;
      right: var(--ar-callbar-right, 16px);
      bottom: 16px;
      z-index: 60;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: var(--ar-space-2);
      max-width: calc(100vw - var(--ar-callbar-right, 16px) - 16px);
    }
    .shell__scrim {
      display: none;
    }
    @include bp.small {
      .shell__callbars {
        left: 8px;
        right: 8px;
        bottom: calc(8px + env(safe-area-inset-bottom, 0px));
        align-items: stretch;
        max-width: none;
      }
    }
    @include bp.shell-drawer {
      .shell__scrim {
        display: block;
        position: fixed;
        inset: 0;
        z-index: var(--ar-z-modal);
        border: 0;
        padding: 0;
        background: transparent;
      }
    }
    .shell__main {
      position: relative;
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      height: 100%;
      /* A soft cobalt light falloff in the dark theme; nothing in light. */
      background-image: var(--ar-page-glow);
    }
    .shell__content {
      flex: 1;
      min-height: 0;
      min-width: 0;
      overflow-x: auto;
      display: flex;
      flex-direction: column;
    }
    /* Room below the page for the call bar (whatsapp-call-bar.ts sets --ar-callbar-h), at every width, so
       it never sits over a grid's rows or a form's last field; 0 when no bar is showing. */
    .shell__content {
      padding-bottom: var(--ar-callbar-h, 0px);
    }
    .shell__content > :not(router-outlet) {
      flex: 1;
      min-height: 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .shell__acting {
      flex: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ar-space-3);
      padding: var(--ar-space-2) var(--ar-space-4);
      background: var(--ar-amber-500);
      color: var(--ar-on-attention);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .shell__acting button {
      border: 1px solid var(--ar-on-attention);
      border-radius: var(--ar-radius-chip);
      background: transparent;
      color: var(--ar-on-attention);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      padding: var(--ar-space-1) var(--ar-space-2h);
      min-height: 24px;
      cursor: pointer;
    }
    .shell__banner {
      flex: none;
      display: flex;
      align-items: center;
      gap: var(--ar-space-3);
      padding: var(--ar-space-2) var(--ar-space-4);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .shell__banner--offline {
      background: var(--ar-surface-dark);
      color: var(--ar-white);
      border-bottom: 1px solid var(--ar-line-300);
    }
    .shell__banner--update {
      background: var(--ar-ai-fill);
      color: #ffffff;
      justify-content: space-between;
    }
    .shell__banner--update button {
      border: 1px solid var(--ar-bg-100);
      border-radius: var(--ar-radius-chip);
      background: transparent;
      color: #ffffff;
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      padding: var(--ar-space-1) var(--ar-space-2h);
      min-height: 24px;
      cursor: pointer;
    }
    .shell__banner--update button:hover {
      background: rgba(255, 255, 255, 0.15);
    }
  `,
})
export class ArAppShell {
  protected readonly dialogs = inject(ConfirmService);
  protected readonly drawer = inject(NavDrawer);
  protected readonly pageContext = inject(PageContextService);

  @HostListener('document:keydown.escape')
  protected closeDrawer(): void {
    this.drawer.close();
    this.pageContext.closeDrawer();
  }

  /** Every form, page or popup: a field is checked as the person leaves it. */
  @HostListener('document:focusout', ['$event'])
  protected checkField(e: FocusEvent): void {
    checkOnLeave(e.target);
  }

  protected readonly acting = inject(AgencyActingStore);
  protected readonly pwa = inject(PwaService);
  protected readonly switcher = inject(AccountSwitcher);
  protected readonly user = inject(CurrentUserService);
  /** Loads the drop-down lists once per sign-in, so every form has them. */
  private readonly pickLists = inject(PickListStore);
  protected readonly toasts = inject(ToastService);
  protected readonly returning = signal(false);

  constructor() {
    // Reserve the host before its lazy component loads, so the first request
    // queues here rather than falling back to a native browser dialog.
    this.dialogs.hostAttached = true;
    // The workspace's base currency, so every screen that shows money knows it (rupees until it arrives).
    void inject(CurrencyStore).load();
    // The shell is exactly one screen tall and each page scrolls inside it, so the window itself
    // never scrolls: no second scrollbar at the far right (e.g. from pop-ups attached to <body>).
    const root = document.documentElement;
    root.classList.add('ar-shell-open');
    inject(DestroyRef).onDestroy(() => {
      this.dialogs.hostAttached = false;
      root.classList.remove('ar-shell-open');
    });
    void this.acting.refresh();
  }

  protected async returnToSelf(): Promise<void> {
    this.returning.set(true);
    try {
      await this.switcher.returnToSelf();
    } catch (e) {
      this.returning.set(false);
      this.toasts.error(
        readApiError(e, 'Could not return to your account. Sign out and in again.'),
      );
    }
  }

  protected async exit(): Promise<void> {
    await this.acting.leave();
    window.location.assign('/settings/agency');
  }
}
