import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AccountRecoveryService } from '@autoreach/api/identity/account-recovery.service';
import { ArButton } from '@autoreach/ui';

type Mode = 'password' | 'workspace';

/**
 * Account recovery for a signed-out visitor: emails a password-reset link, or — because
 * sign-in needs the workspace name and forgetting it locks someone out just as surely —
 * emails the workspace names an address belongs to.
 *
 * The success message is the same whether or not the address has an account. That is the
 * point: this screen must not become a way to find out who uses AutoReach.
 */
import { workspaceSlug } from '@autoreach/core/util/workspace-slug';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { ArAuthShell } from './auth-shell';
@Component({
  selector: 'ar-forgot-password',
  imports: [ArButton, RouterLink, ArAuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-auth-shell>
      <form (submit)="submit($event)">
        <h1 class="lg__title">
          {{ i18n.t(mode() === 'password' ? 'Reset your password' : 'Find your workspace') }}
        </h1>
        <p class="lg__sub">
          @if (mode() === 'password') {
            {{
              i18n.t(
                "Enter the email address on your account and we'll send you a link to choose a new password."
              )
            }}
          } @else {
            {{
              i18n.t(
                "Enter the email address on your account and we'll email you the workspace name to sign in with."
              )
            }}
          }
        </p>

        @if (error(); as e) {
          <p class="lg__error">{{ e }}</p>
        }

        @if (sent()) {
          <p class="lg__ok">
            If there is an account for <strong>{{ email() }}</strong
            >, an email is on its way. It can take a minute — check your spam folder too.
          </p>
        } @else {
          @if (mode() === 'password') {
            <label class="lg__field">
              <span
                >{{ i18n.t('Workspace') }}
                <em class="lg__opt">{{ i18n.t('— leave blank for the host') }}</em></span
              >
              <input
                class="ar-field__input"
                name="tenant"
                autocapitalize="none"
                placeholder="e.g. Sun Energy Automation"
                [value]="workspace()"
                (input)="workspace.set($any($event.target).value)"
              />
            </label>
          }
          <label class="lg__field">
            <span>{{ i18n.t('Email') }}</span>
            <input
              class="ar-field__input"
              type="email"
              name="email"
              autocomplete="email"
              autocapitalize="none"
              [value]="email()"
              (input)="email.set($any($event.target).value)"
            />
          </label>
          <button ar-button type="submit" variant="primary" [disabled]="busy() || !canSubmit()">
            {{
              i18n.t(
                busy()
                  ? 'Sending…'
                  : mode() === 'password'
                    ? 'Send reset link'
                    : 'Email me my workspace'
              )
            }}
          </button>
        }

        <div class="fp__links">
          <a class="lg__link" routerLink="/login">{{ i18n.t('Back to sign in') }}</a>

          <button type="button" class="lg__link fp__linkbtn" (click)="switchMode()">
            {{
              i18n.t(mode() === 'password' ? 'Forgot your workspace?' : 'Reset a password instead')
            }}
          </button>
        </div>
      </form>
    </ar-auth-shell>
  `,
  styles: `
    .lg__ok {
      margin: 0 0 var(--ar-space-3h);
      padding: var(--ar-space-2h) var(--ar-space-3);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-bg-100);
      color: var(--ar-ink-700);
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
    }
    .fp__links {
      display: flex;
      justify-content: space-between;
      gap: var(--ar-space-3);
      margin-top: var(--ar-space-4);
    }
    .fp__linkbtn {
      border: 0;
      background: transparent;
      padding: 0;
      cursor: pointer;
    }
  `,
})
export class ArForgotPassword {
  protected readonly i18n = inject(LanguageService);
  private readonly recovery = inject(AccountRecoveryService);

  protected readonly mode = signal<Mode>('password');
  protected readonly workspace = signal('');
  protected readonly email = signal('');
  protected readonly busy = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly canSubmit = computed(() => /^\S+@\S+\.\S+$/.test(this.email().trim()));

  protected switchMode(): void {
    this.mode.update((m) => (m === 'password' ? 'workspace' : 'password'));
    this.sent.set(false);
    this.error.set(null);
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canSubmit() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const email = this.email().trim();
      await firstValueFrom(
        this.mode() === 'password'
          ? this.recovery.forgotPassword({
              workspace: workspaceSlug(this.workspace()) || null,
              email,
            })
          : this.recovery.forgotWorkspace({ email }),
      );
      this.sent.set(true);
    } catch (e: unknown) {
      this.error.set(
        (e as { status?: number })?.status === 429
          ? 'Too many requests from this network. Try again in an hour.'
          : "We couldn't send that just now. Check your connection and try again.",
      );
    } finally {
      this.busy.set(false);
    }
  }
}
