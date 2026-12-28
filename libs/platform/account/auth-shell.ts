import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  inject,
  input,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { HostBrandStore } from '@autoreach/core/services/host-brand.store';
import { ArBrand } from '@autoreach/layout/brand';
import { ArLanguageSwitch } from '@autoreach/layout/language-switch';
import { ArThemeToggle } from '@autoreach/layout/theme-toggle';
import { ArIcon } from '@autoreach/ui';
import { ArAuthShowcase } from './auth-showcase';

/**
 * Shared split-screen auth shell used by Sign in, Create a workspace, and
 * Reset your password: left showcase panel + right card with language/theme
 * switches, brand header, security trust badges, and footer.
 */
@Component({
  selector: 'ar-auth-shell',
  imports: [RouterLink, ArAuthShowcase, ArBrand, ArIcon, ArLanguageSwitch, ArThemeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <ar-auth-showcase class="lg__show" />
    <main class="lg">
      <div class="lg__top"><ar-language-switch /><ar-theme-toggle /></div>
      <div class="lg__card">
        <div class="lg__brand">
          <ar-brand [logoSrc]="logoSrc()" />
        </div>
        <ng-content />
      </div>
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
    ar-auth-shell {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      min-height: 100vh;
      background: var(--ar-bg-100);
    }
    ar-auth-shell .lg {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--ar-space-4h);
      padding: 72px var(--ar-space-6) var(--ar-space-8);
    }
    ar-auth-shell .lg__top {
      position: absolute;
      top: 20px;
      right: 24px;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ar-space-2);
    }
    ar-auth-shell .lg__card {
      width: 380px;
      max-width: 100%;
      padding: var(--ar-space-8) 30px 26px;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-modal);
      box-shadow: var(--ar-shadow-pop);
    }
    ar-auth-shell .lg__brand {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-6);
    }
    ar-auth-shell .lg__title {
      margin: 0;
      font: 700 24px var(--ar-font-sans);
      letter-spacing: -0.02em;
      color: var(--ar-ink-900);
    }
    ar-auth-shell .lg__sub {
      margin: var(--ar-space-1h) 0 var(--ar-space-6);
      font: 400 var(--ar-fs-md)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    ar-auth-shell .lg__error {
      margin: 0 0 var(--ar-space-3h);
      padding: var(--ar-space-2) var(--ar-space-3);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-red-100);
      color: var(--ar-red-600);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    ar-auth-shell .lg__field {
      display: block;
      margin-bottom: var(--ar-space-3h);
    }
    ar-auth-shell .lg__field > span,
    ar-auth-shell .lg__field > label {
      display: block;
      margin-bottom: var(--ar-space-1h);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    ar-auth-shell .lg__field input[aria-invalid='true'] {
      border-color: var(--ar-red-600);
    }
    ar-auth-shell .lg__field-error {
      margin: var(--ar-space-1h) 0 0;
      color: var(--ar-red-600);
      font-size: var(--ar-fs-sm);
    }
    ar-auth-shell .lg__opt {
      font-style: normal;
      font-weight: 400;
      color: var(--ar-ink-400);
    }
    ar-auth-shell .lg__card button[ar-button] {
      width: 100%;
      height: 40px;
      justify-content: center;
      font-size: var(--ar-fs-md);
    }
    ar-auth-shell .lg__hint {
      margin: var(--ar-space-3h) 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      text-align: center;
    }
    ar-auth-shell .lg__link {
      color: var(--ar-blue-600);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    ar-auth-shell .lg__link--btn {
      display: block;
      margin: var(--ar-space-2h) auto 0;
      border: 0;
      background: none;
      cursor: pointer;
      font: inherit;
      font-size: var(--ar-fs-sm);
    }
    ar-auth-shell .lg__trust {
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
    ar-auth-shell .lg__trust li {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
    }
    ar-auth-shell .lg__trust ar-icon {
      color: var(--ar-green-600);
    }
    ar-auth-shell .lg__foot {
      margin: 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      text-align: center;
    }
    ar-auth-shell .lg__foot-link {
      color: inherit;
      text-decoration: underline;
      white-space: nowrap;
    }
    @include bp.tablet {
      ar-auth-shell {
        grid-template-columns: minmax(0, 1fr);
      }
      ar-auth-shell .lg__show {
        display: none;
      }
    }
  `,
})
export class ArAuthShell {
  protected readonly i18n = inject(LanguageService);
  protected readonly hostBrand = inject(HostBrandStore);
  readonly logoSrc = input<string | null>(null);
}
