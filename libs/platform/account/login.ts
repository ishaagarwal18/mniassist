import {
  isRawHttpText,
  isRuntimeFault,
  statusExplanation,
} from '@autoreach/core/http/plain-errors';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { TwoFactorRequiredError } from '@autoreach/core/auth/two-factor';
import {
  EmailConfirmationRequiredError,
  PasswordChangeRequiredError,
} from '@autoreach/core/auth/sign-in-challenge';
import { AccountRecoveryService } from '@autoreach/api/identity/account-recovery.service';
import { BrandingService } from '@autoreach/api/branding';
import {
  ExternalLoginService,
  type ExternalLoginProviderDto,
} from '@autoreach/api/identity/external-login.service';
import { beginExternalLogin, beginSsoLogin } from '@autoreach/core/auth/external-login';
import { SsoService } from '@autoreach/api/controllers/sso.service';
import type { SsoDiscoveryDto } from '@autoreach/api/identity/models';
import { ArButton, ArIcon, ArPasswordField } from '@autoreach/ui';
import { ArThemeToggle } from '@autoreach/layout/theme-toggle';
import { ArLanguageSwitch } from '@autoreach/layout/language-switch';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { ArAuthShowcase } from './auth-showcase';
import { ArBrand } from '@autoreach/layout/brand';
import { HostBrandStore } from '@autoreach/core/services/host-brand.store';
import { workspaceSlug } from '@autoreach/core/util/workspace-slug';

/** An address worth asking the server about SSO for; usernames and phone numbers are not. */
export function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * The sign-in screen. Username + password (ABP's password grant). Rendered outside the app shell, so a
 * signed-out visitor never sees the navigation.
 */
@Component({
  selector: 'ar-login',
  imports: [
    ArButton,
    ArIcon,
    ArPasswordField,
    RouterLink,
    ArThemeToggle,
    ArLanguageSwitch,
    ArAuthShowcase,
    ArBrand,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-auth-showcase class="lg__show" />
    <main class="lg">
      <div class="lg__top"><ar-language-switch /><ar-theme-toggle /></div>
      <form class="lg__card" novalidate (submit)="submit($event)">
        <div class="lg__brand">
          <ar-brand [logoSrc]="workspaceLogo()" />
        </div>
        @if (step() === 'code') {
          <h1 class="lg__title">{{ i18n.t('Two-step verification') }}</h1>
          <p class="lg__sub">
            @if (useRecovery()) {
              {{
                i18n.t(
                  'Enter one of the recovery codes you saved when you set up two-step verification. Each code works once.'
                )
              }}
            } @else {
              {{ i18n.t('Enter the 6-digit code from your authenticator app.') }}
            }
          </p>

          @if (error(); as e) {
            <p class="lg__error">{{ e }}</p>
          }

          @if (useRecovery()) {
            <label class="lg__field">
              <span>{{ i18n.t('Recovery code') }}</span>
              <input
                class="ar-field__input ar-mono"
                name="recoveryCode"
                autocomplete="off"
                autocapitalize="none"
                spellcheck="false"
                data-autofocus
                [value]="secondFactor()"
                (input)="secondFactor.set($any($event.target).value)"
              />
            </label>
          } @else {
            <label class="lg__field">
              <span>{{ i18n.t('Authentication code') }}</span>
              <input
                class="ar-field__input lg__code"
                name="code"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="7"
                data-autofocus
                [value]="secondFactor()"
                (input)="secondFactor.set($any($event.target).value)"
              />
            </label>
          }

          <button ar-button type="submit" variant="primary" [disabled]="busy() || !canVerify()">
            {{ i18n.t(busy() ? 'Verifying…' : 'Verify') }}
          </button>

          <button type="button" class="lg__link lg__link--btn" (click)="toggleRecovery()">
            {{
              i18n.t(
                useRecovery()
                  ? 'Use your authenticator app'
                  : 'Lost your phone? Use a recovery code'
              )
            }}
          </button>
          <button type="button" class="lg__link lg__link--btn" (click)="backToPassword()">
            {{ i18n.t('Back to sign in') }}
          </button>
        } @else if (step() === 'new-password') {
          <h1 class="lg__title">{{ i18n.t('Choose a new password') }}</h1>
          <p class="lg__sub">
            @if (passwordChangeReason() === 'PeriodicallyChangePassword') {
              {{
                i18n.t(
                  'Your password is older than your workspace allows. Choose a new one to continue.'
                )
              }}
            } @else {
              {{
                i18n.t('Your administrator set a temporary password. Choose your own to continue.')
              }}
            }
          </p>

          @if (error(); as e) {
            <p class="lg__error">{{ e }}</p>
          }

          <label class="lg__field">
            <span>{{ i18n.t('New password') }}</span>
            <ar-password-field>
              <input
                class="ar-field__input"
                type="password"
                name="newPassword"
                autocomplete="new-password"
                data-autofocus
                [value]="newPassword()"
                (input)="newPassword.set($any($event.target).value)"
              />
            </ar-password-field>
          </label>
          <label class="lg__field">
            <span>{{ i18n.t('Type it again') }}</span>
            <ar-password-field>
              <input
                class="ar-field__input"
                type="password"
                name="confirmNewPassword"
                autocomplete="new-password"
                [value]="confirmNewPassword()"
                (input)="confirmNewPassword.set($any($event.target).value)"
              />
            </ar-password-field>
          </label>

          <button
            ar-button
            type="submit"
            variant="primary"
            [disabled]="busy() || !canSetNewPassword()"
          >
            {{ i18n.t(busy() ? 'Saving…' : 'Save and sign in') }}
          </button>
          <button type="button" class="lg__link lg__link--btn" (click)="backToPassword()">
            {{ i18n.t('Back to sign in') }}
          </button>
        } @else if (step() === 'confirm-email') {
          <h1 class="lg__title">Confirm your email first</h1>
          <p class="lg__sub">
            Your workspace only lets people sign in once their email address is confirmed.
            @if (unconfirmedEmail(); as m) {
              We can send a confirmation link to <strong>{{ m }}</strong
              >.
            }
          </p>

          @if (error(); as e) {
            <p class="lg__error">{{ e }}</p>
          }
          @if (confirmationSent()) {
            <p class="lg__note">
              If that address has an account, a confirmation link is on its way. Open it, then sign
              in again.
            </p>
          } @else {
            <button
              ar-button
              type="button"
              variant="primary"
              [disabled]="busy()"
              (click)="sendConfirmation()"
            >
              {{ busy() ? 'Sending…' : 'Send me a confirmation link' }}
            </button>
          }
          <button type="button" class="lg__link lg__link--btn" (click)="backToPassword()">
            {{ i18n.t('Back to sign in') }}
          </button>
        } @else {
          <h1 class="lg__title">{{ i18n.t('Welcome back') }}</h1>
          <p class="lg__sub">
            {{ i18n.t('Sign in to your workspace to pick up where your team left off.') }}
          </p>

          @if (error(); as e) {
            <p class="lg__error">{{ e }}</p>
          }

          <label class="lg__field">
            <span
              >{{ i18n.t('Workspace') }}
              <em class="lg__opt">{{ i18n.t('— leave blank for the host') }}</em></span
            >
            <input
              class="ar-field__input"
              name="tenant"
              autocapitalize="none"
              autocomplete="organization"
              placeholder="e.g. Sun Energy Automation"
              [value]="tenant()"
              (input)="tenant.set($any($event.target).value)"
              (blur)="previewWorkspaceBranding()"
            />
          </label>

          <div class="lg__field">
            <label for="login-username">{{ i18n.t('Username, email or phone number') }}</label>
            <input
              class="ar-field__input"
              id="login-username"
              name="username"
              autocomplete="username"
              autocapitalize="none"
              required
              [attr.aria-invalid]="usernameMissing() ? 'true' : null"
              [attr.aria-describedby]="usernameMissing() ? 'login-username-error' : null"
              [value]="username()"
              (input)="username.set($any($event.target).value)"
            />
            @if (usernameMissing()) {
              <p class="lg__field-error" id="login-username-error">
                {{ i18n.t('Enter your username, email or phone number.') }}
              </p>
            }
          </div>
          @if (sso(); as s) {
            <div class="lg__sso" role="status">
              <p class="lg__sso-text">
                {{
                  s.ssoEnforced
                    ? i18n.t('Your company signs in with {0}.', s.displayName ?? 'single sign-on')
                    : i18n.t(
                        'Your company also lets you sign in with {0}.',
                        s.displayName ?? 'single sign-on'
                      )
                }}
              </p>
              <button
                ar-button
                type="button"
                [variant]="s.ssoEnforced ? 'primary' : 'ghost'"
                [disabled]="busy()"
                (click)="continueWithSso()"
              >
                {{ i18n.t('Continue with {0}', s.displayName ?? 'SSO') }}
              </button>
            </div>
          }
          @if (!ssoEnforced()) {
            <div class="lg__field">
              <label for="login-password">{{ i18n.t('Password') }}</label>
              <ar-password-field>
                <input
                  class="ar-field__input"
                  id="login-password"
                  type="password"
                  name="password"
                  autocomplete="current-password"
                  required
                  [attr.aria-invalid]="passwordMissing() ? 'true' : null"
                  [attr.aria-describedby]="passwordMissing() ? 'login-password-error' : null"
                  [value]="password()"
                  (input)="password.set($any($event.target).value)"
                />
              </ar-password-field>
              @if (passwordMissing()) {
                <p class="lg__field-error" id="login-password-error">
                  {{ i18n.t('Enter your password.') }}
                </p>
              }
            </div>
          }
          <label class="lg__remember">
            <input
              type="checkbox"
              [checked]="rememberMe()"
              (change)="rememberMe.set($any($event.target).checked)"
            />
            {{ i18n.t('Keep me signed in') }}
          </label>

          @if (!ssoEnforced()) {
            <button ar-button type="submit" variant="primary" [disabled]="busy()">
              {{ i18n.t(busy() ? 'Signing in…' : 'Sign in') }}
            </button>
          }

          @if (externalProviders().length) {
            <div class="lg__or">
              <span>{{ i18n.t('or') }}</span>
            </div>
            <div class="lg__external">
              @for (p of externalProviders(); track p.name) {
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  (click)="continueWith(p)"
                >
                  {{ i18n.t('Sign in with {0}', p.name) }}
                </button>
              }
            </div>
          }

          <a class="lg__link lg__link--forgot" routerLink="/forgot-password">{{
            i18n.t('Forgot password?')
          }}</a>
          @if (!hostBrand.hidePlatform()) {
            <p class="lg__new">
              @if (hostBrand.isReseller()) {
                <a class="lg__link" routerLink="/signup">{{ i18n.t('Create a workspace') }}</a>
              } @else {
                {{ i18n.t('New to MNI Assist?') }}
                <a class="lg__link" routerLink="/signup">{{ i18n.t('Create a workspace') }}</a>
              }
            </p>
          }
        }
      </form>
      <ul class="lg__trust" aria-label="Security">
        <li><ar-icon name="shield" [size]="14" /> {{ i18n.t('Encrypted sign-in') }}</li>
        <li><ar-icon name="check" [size]="14" /> {{ i18n.t('DPDP-ready consent records') }}</li>
        <li><ar-icon name="user" [size]="14" /> {{ i18n.t('Role-based access') }}</li>
      </ul>
      <footer class="lg__foot">
        @if (hostBrand.isReseller()) {
          <span translate="no">{{ hostBrand.name() }}</span> ·
          @if (hostBrand.privacyUrl(); as privacy) {
            <a [href]="privacy" rel="noopener" target="_blank" class="lg__foot-link">{{
              i18n.t('Privacy policy')
            }}</a>
          } @else {
            <a routerLink="/privacy" class="lg__foot-link">{{ i18n.t('Privacy policy') }}</a>
          }
          ·
        } @else {
          MNI Assist — AI Business Engagement Platform for Industrial Companies ·
          <a routerLink="/privacy" class="lg__foot-link">{{ i18n.t('Privacy policy') }}</a> ·
          <a routerLink="/terms" class="lg__foot-link">{{ i18n.t('Terms of service') }}</a> ·
        }
        <a routerLink="/status" class="lg__foot-link">{{ i18n.t('System status') }}</a>
      </footer>
    </main>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      min-height: 100vh;
      background: var(--ar-bg-100);
    }
    .lg {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--ar-space-4h);
      padding: 72px var(--ar-space-6) var(--ar-space-8);
    }
    .lg__top {
      position: absolute;
      top: 20px;
      right: 24px;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ar-space-2);
    }
    .lg__code {
      font: 600 var(--ar-fs-xl) var(--ar-font-mono);
      letter-spacing: 0.3em;
      text-align: center;
    }
    .lg__link--btn {
      display: block;
      margin: var(--ar-space-2h) auto 0;
      border: 0;
      background: none;
      cursor: pointer;
      font: inherit;
      font-size: var(--ar-fs-sm);
    }
    .lg__note {
      margin: 0 0 var(--ar-space-3);
      padding: var(--ar-space-2h) var(--ar-space-3);
      border-radius: var(--ar-radius-chip);
      background: var(--ar-bg-100);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .lg__card {
      width: 380px;
      max-width: 100%;
      padding: var(--ar-space-8) 30px 26px;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-modal);
      box-shadow: var(--ar-shadow-pop);
    }
    .lg__brand {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-6);
    }
    .lg__title {
      margin: 0;
      font: 700 24px var(--ar-font-sans);
      letter-spacing: -0.02em;
      color: var(--ar-ink-900);
    }
    .lg__sub {
      margin: var(--ar-space-1h) 0 var(--ar-space-6);
      font: 400 var(--ar-fs-md)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .lg__error {
      margin: 0 0 var(--ar-space-3h);
      padding: var(--ar-space-2) var(--ar-space-3);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-red-100);
      color: var(--ar-red-600);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .lg__field {
      display: block;
      margin-bottom: var(--ar-space-3h);
    }
    .lg__field > span,
    .lg__field > label {
      display: block;
      margin-bottom: var(--ar-space-1h);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .lg__field input[aria-invalid='true'] {
      border-color: var(--ar-red-600);
    }
    .lg__field-error {
      margin: var(--ar-space-1h) 0 0;
      color: var(--ar-red-600);
      font-size: var(--ar-fs-sm);
    }
    .lg__opt {
      font-style: normal;
      font-weight: 400;
      color: var(--ar-ink-400);
    }
    .lg__remember {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-4h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .lg__card button[ar-button] {
      width: 100%;
      height: 40px;
      justify-content: center;
      font-size: var(--ar-fs-md);
    }
    .lg__or {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2h);
      margin: var(--ar-space-4) 0 var(--ar-space-3);
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .lg__or::before,
    .lg__or::after {
      content: '';
      flex: 1;
      border-top: 1px solid var(--ar-line-200);
    }
    .lg__sso {
      display: grid;
      gap: var(--ar-space-2);
      padding: var(--ar-space-2h) var(--ar-space-3);
      border: 1px solid var(--ar-ai-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-teal-50, var(--ar-bg-100));
    }
    .lg__sso-text {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .lg__external {
      display: grid;
      gap: var(--ar-space-2);
    }
    .lg__hint {
      margin: var(--ar-space-3h) 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      text-align: center;
    }
    .lg__link {
      color: var(--ar-blue-600);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .lg__link--forgot {
      display: block;
      margin-top: var(--ar-space-3h);
      text-align: center;
    }
    .lg__new {
      margin: var(--ar-space-4h) 0 0;
      padding-top: var(--ar-space-4);
      border-top: 1px solid var(--ar-line-200);
      text-align: center;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .lg__trust {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--ar-space-1h) var(--ar-space-4h);
      margin: 0;
      padding: 0;
      list-style: none;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
    }
    .lg__trust li {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
    }
    .lg__trust ar-icon {
      color: var(--ar-green-600);
    }
    .lg__foot {
      margin: 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      text-align: center;
    }
    .lg__foot-link {
      color: inherit;
      text-decoration: underline;
      white-space: nowrap;
    }
    @include bp.tablet {
      :host {
        grid-template-columns: minmax(0, 1fr);
      }
      .lg__show {
        display: none;
      }
    }
  `,
})
export class ArLogin {
  protected readonly i18n = inject(LanguageService);
  private readonly account = inject(CurrentUserService);
  private readonly router = inject(Router);
  private readonly branding = inject(BrandingService);

  protected readonly tenant = signal('');
  protected readonly username = signal('');
  protected readonly password = signal('');
  private readonly submitted = signal(false);
  protected readonly usernameMissing = computed(() => this.submitted() && !this.username().trim());
  protected readonly passwordMissing = computed(() => this.submitted() && !this.password());
  protected readonly rememberMe = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  /**
   * Password first. The other steps only after the server asks: a second factor, a new
   * password (set by an admin, or past its age), or a confirmed email address.
   */
  protected readonly step = signal<'password' | 'code' | 'new-password' | 'confirm-email'>(
    'password',
  );

  private readonly recovery = inject(AccountRecoveryService);
  protected readonly passwordChangeReason = signal<string>('ShouldChangePasswordOnNextLogin');
  private changePasswordToken = '';
  protected readonly newPassword = signal('');
  protected readonly confirmNewPassword = signal('');
  protected readonly canSetNewPassword = computed(
    () =>
      this.newPassword().length >= 6 &&
      this.newPassword() === this.confirmNewPassword() &&
      this.newPassword() !== this.password(),
  );
  protected readonly unconfirmedEmail = signal<string | null>(null);
  protected readonly confirmationSent = signal(false);
  protected readonly useRecovery = signal(false);
  protected readonly secondFactor = signal('');
  protected readonly canVerify = computed(() => {
    const v = this.secondFactor().trim();
    return this.useRecovery() ? v.length >= 6 : v.replace(/\D/g, '').length === 6;
  });

  // Pre-auth branding preview — a signed-out visitor typing their workspace name
  // sees that workspace's own logo/colour appear, the same identity BrandingStore
  // applies once they're actually signed in. Best-effort only: a lookup failure
  // (unknown workspace, network hiccup) just leaves AutoReach's own defaults in
  // place rather than surfacing an error on a field that isn't required yet.
  protected readonly workspaceLogo = signal<string | null>(null);
  protected readonly hostBrand = inject(HostBrandStore);
  protected readonly workspacePrimaryColor = signal<string | null>(null);
  private lastPreviewedWorkspace = '';

  protected readonly canSubmit = computed(
    () => this.username().trim().length > 0 && this.password().length > 0,
  );

  /** Google / Microsoft, when this deployment has client ids for them (M01-7). */
  protected readonly externalProviders = signal<ExternalLoginProviderDto[]>([]);
  private readonly externalLogin = inject(ExternalLoginService);

  constructor() {
    if (this.account.isAuthenticated()) {
      void this.router.navigateByUrl('/home');
    }

    this.externalLogin.getProviders({ skipHandleError: true }).subscribe({
      next: (r) => this.externalProviders.set(r.items ?? []),
      error: () => this.externalProviders.set([]),
    });
  }

  // ---- Sign in with SSO (M01-7) ---------------------------------------------------------------
  private readonly ssoApi = inject(SsoService);
  /** The workspace IdP for the email typed, when it offers browser sign-in. */
  protected readonly sso = signal<SsoDiscoveryDto | null>(null);
  /** The workspace asked to hide passwords for this domain: SSO is the only way in. */
  protected readonly ssoEnforced = computed(() => !!this.sso()?.ssoEnforced);
  private ssoLookup?: ReturnType<typeof setTimeout>;
  private readonly watchSso = effect(() => {
    const email = this.username().trim();
    clearTimeout(this.ssoLookup);
    if (!looksLikeEmail(email)) {
      this.sso.set(null);
      return;
    }
    this.ssoLookup = setTimeout(() => {
      this.ssoApi.discover(email, { skipHandleError: true }).subscribe({
        next: (d) => {
          if (this.username().trim() !== email) return;
          this.sso.set(d.ssoAvailable && d.clientId && d.authorizationEndpoint ? d : null);
        },
        error: () => this.sso.set(null),
      });
    }, 400);
  });
  private readonly stopSsoLookup = inject(DestroyRef).onDestroy(() => clearTimeout(this.ssoLookup));

  protected continueWithSso(): void {
    const s = this.sso();
    if (!s?.clientId || !s.authorizationEndpoint) return;
    beginSsoLogin(
      { clientId: s.clientId, authorizationEndpoint: s.authorizationEndpoint },
      this.username().trim(),
      { rememberMe: this.rememberMe(), workspace: s.tenantName ?? workspaceSlug(this.tenant()) },
    );
  }

  protected continueWith(p: ExternalLoginProviderDto): void {
    beginExternalLogin(p, {
      mode: 'signin',
      rememberMe: this.rememberMe(),
      workspace: workspaceSlug(this.tenant()),
    });
  }

  protected async previewWorkspaceBranding(): Promise<void> {
    const name = workspaceSlug(this.tenant());
    if (!name || name === this.lastPreviewedWorkspace) return;
    this.lastPreviewedWorkspace = name;

    if (!name) {
      this.workspaceLogo.set(null);
      this.workspacePrimaryColor.set(null);
      return;
    }

    try {
      const found = await this.account.resolveTenant(name);
      if (!found?.success || !found.tenantId || name !== workspaceSlug(this.tenant())) return;

      const branding = await firstValueFrom(this.branding.publicByTenantId(found.tenantId));
      if (name !== workspaceSlug(this.tenant())) return; // stale by the time this resolved
      this.workspaceLogo.set(branding.logoDataUrl ?? null);
      this.workspacePrimaryColor.set(branding.primaryColor ?? null);
    } catch {
      // Unknown workspace or a network hiccup — leave AutoReach's own identity
      // showing. The real validation (does this workspace exist) happens at
      // actual sign-in, not here.
      this.workspaceLogo.set(null);
      this.workspacePrimaryColor.set(null);
    }
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.step() === 'code') {
      await this.verify();
      return;
    }
    if (this.step() === 'new-password') {
      await this.saveNewPassword();
      return;
    }
    if (this.step() !== 'password') return;
    if (this.busy()) return;
    if (this.ssoEnforced()) {
      this.continueWithSso();
      return;
    }
    this.error.set(null);
    this.submitted.set(true);
    if (!this.canSubmit()) {
      const form = event.currentTarget as HTMLFormElement;
      const field = form.elements.namedItem(this.usernameMissing() ? 'username' : 'password');
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    this.busy.set(true);
    try {
      await this.account.signIn(
        this.username().trim(),
        this.password(),
        this.rememberMe(),
        workspaceSlug(this.tenant()),
      );
    } catch (e: unknown) {
      if (e instanceof TwoFactorRequiredError) {
        this.secondFactor.set('');
        this.useRecovery.set(false);
        this.step.set('code');
      } else if (e instanceof PasswordChangeRequiredError) {
        this.passwordChangeReason.set(e.reason);
        this.changePasswordToken = e.changePasswordToken;
        this.newPassword.set('');
        this.confirmNewPassword.set('');
        this.step.set('new-password');
      } else if (e instanceof EmailConfirmationRequiredError) {
        this.unconfirmedEmail.set(e.email);
        this.confirmationSent.set(false);
        this.step.set('confirm-email');
      } else {
        this.error.set(this.readError(e));
      }
      this.busy.set(false);
    }
  }

  private async verify(): Promise<void> {
    if (!this.canVerify() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    const value = this.secondFactor().trim();
    try {
      await this.account.completeTwoFactorSignIn(
        this.username().trim(),
        this.password(),
        this.rememberMe(),
        this.useRecovery() ? { recoveryCode: value } : { code: value },
      );
    } catch (e: unknown) {
      this.error.set(this.readSecondFactorError(e));
      this.secondFactor.set('');
      this.busy.set(false);
    }
  }

  private async saveNewPassword(): Promise<void> {
    if (!this.canSetNewPassword() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.account.completeSignInWithNewPassword(
        this.username().trim(),
        this.password(),
        this.rememberMe(),
        this.changePasswordToken,
        this.newPassword(),
      );
    } catch (e: unknown) {
      // The password rules' own reasons ("Passwords must have at least one digit") — safe to show.
      this.error.set(this.readError(e));
      this.busy.set(false);
    }
  }

  protected async sendConfirmation(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.recovery.sendEmailConfirmation({
          workspace: workspaceSlug(this.tenant()) || null,
          email: this.unconfirmedEmail() ?? this.username().trim(),
        }),
      );
      this.confirmationSent.set(true);
    } catch {
      this.error.set('Too many requests from here. Wait a while and try again.');
    } finally {
      this.busy.set(false);
    }
  }

  protected toggleRecovery(): void {
    this.useRecovery.update((v) => !v);
    this.secondFactor.set('');
    this.error.set(null);
  }

  protected backToPassword(): void {
    this.submitted.set(false);
    this.step.set('password');
    this.password.set('');
    this.secondFactor.set('');
    this.error.set(null);
  }

  /** ABP's English messages for these are terse; the lockout one is already plain. */
  private readSecondFactorError(e: unknown): string {
    const message = this.readError(e);
    if (/invalid authenticator code/i.test(message)) {
      return 'That code is not right. Check that the time on your phone is correct and try the current code.';
    }
    if (/invalid recovery code/i.test(message)) {
      return 'That recovery code is not right, or it has already been used.';
    }
    return message;
  }

  private readError(e: unknown): string {
    const err = e as {
      status?: number;
      error?: { error_description?: string; error?: string };
      message?: string;
    };
    // An OAuth code such as "invalid_grant" and the browser's own "Http failure response…" line mean nothing to a person.
    const code =
      typeof err?.error?.error === 'string' && err.error.error.includes(' ') ? err.error.error : '';
    const own =
      err?.message && !isRawHttpText(err.message) && !isRuntimeFault(err.message)
        ? err.message
        : '';
    const network =
      err?.status === 0 || (err?.status ?? 0) >= 500
        ? statusExplanation(err?.status ?? 0).content
        : '';
    return (
      err?.error?.error_description ||
      code ||
      own ||
      network ||
      'Wrong sign-in details or password.'
    );
  }
}
