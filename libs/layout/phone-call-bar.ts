import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PhoneCallSession } from '@autoreach/core/services/phone-call.session';
import { ArButton, ArIcon } from '@autoreach/ui';

/**
 * A rep's phone call placed from the app (click-to-call): shows that their phone is ringing, then who they are on the call with and
 * for how long, and how it ended. Docked next to the WhatsApp call bar so every kind of call looks and behaves the same.
 */
@Component({
  selector: 'ar-phone-call-bar',
  imports: [ArButton, ArIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (session.call(); as c) {
      <div
        class="pc"
        [class.pc--live]="session.phase() === 'on-call'"
        [class.pc--ring]="session.phase() === 'ringing-you' || session.phase() === 'placing'"
        [class.pc--bad]="session.phase() === 'failed' || session.phase() === 'not-answered'"
        role="status"
        aria-live="polite"
      >
        <ar-icon name="phone" [size]="15" />
        <span class="pc__who">{{ c.contactName || c.contactNumber || 'Customer' }}</span>
        <span class="pc__state">
          Phone call · {{ session.text() }}
          @if (session.elapsed()) {
            <span class="ar-mono">· {{ session.elapsed() }}</span>
          }
        </span>
        @if (session.over()) {
          <a ar-button variant="ghost" routerLink="/calls" (click)="session.dismiss()"
            >Log the outcome</a
          >
        }
        <button
          ar-button
          type="button"
          variant="ghost"
          [attr.aria-label]="session.over() ? 'Dismiss' : 'Hide this call status'"
          (click)="session.dismiss()"
        >
          {{ session.over() ? 'Done' : 'Hide' }}
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      pointer-events: none;
    }
    .pc {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: var(--ar-space-2h);
      flex-wrap: wrap;
      padding: var(--ar-space-2) var(--ar-space-2h) var(--ar-space-2) var(--ar-space-3h);
      border-radius: var(--ar-radius-card);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      box-shadow: 0 6px 24px rgb(0 0 0 / 0.12);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
      max-width: 100%;
      /* A message stays on one line; the buttons follow it at the right. */
      white-space: nowrap;
    }
    /* Buttons sit at the right end of the card; the first one pushes the rest over. */
    .pc > button:first-of-type,
    .pc > a:first-of-type {
      margin-left: auto;
    }
    .pc--ring {
      border-color: var(--ar-teal-600, #0d9488);
    }
    .pc--live {
      border-color: var(--ar-good-600, #067647);
    }
    .pc--bad {
      border-color: var(--ar-bad-600, #b42318);
    }
    .pc__state {
      color: var(--ar-ink-700, inherit);
    }
  `,
})
export class ArPhoneCallBar {
  protected readonly session = inject(PhoneCallSession);
}
