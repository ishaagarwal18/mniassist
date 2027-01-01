import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
} from '@angular/core';
import { SpeedDialModule } from '@syncfusion/ej2-angular-buttons';

import {
  APP_LANGUAGES,
  LanguageService,
  toAppLanguage,
} from '@autoreach/core/i18n/language.service';
import { registerSyncfusionLicense } from '@autoreach/core/ui/syncfusion-license';

registerSyncfusionLicense();

/**
 * The landing page's language button: Syncfusion's floating action button, opening one action per
 * language, each written in its own script. The app's Syncfusion theme is not loaded on public
 * pages, so the few rules the button needs are here.
 */
@Component({
  selector: 'ar-language-menu',
  imports: [SpeedDialModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <button
      ejs-speeddial
      id="ar-lang-dial"
      type="button"
      cssClass="ar-lang-dial"
      position="BottomRight"
      translate="no"
      [attr.aria-label]="i18n.t('Language')"
      [content]="current()"
      iconCss="ar-globe"
      [items]="items"
      (created)="keepUntranslated()"
      (beforeItemRender)="markLanguage($event)"
      (clicked)="pick($event)"
    ></button>
  `,
  styles: `
    @use 'breakpoints' as bp;

    .ar-lang-dial.e-fab {
      position: fixed;
      z-index: 900;
      right: 16px;
      /* Clear of the footer's back-to-top button. */
      bottom: calc(88px + env(safe-area-inset-bottom));
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 48px;
      padding: 0 18px;
      border: 1px solid rgba(255, 255, 255, 0.24); /* style-tokens: allow */
      border-radius: var(--ar-radius-pill);
      background: linear-gradient(135deg, #2563eb, #0891b2); /* style-tokens: allow */
      color: #fff; /* style-tokens: allow */
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      box-shadow: 0 10px 28px -8px rgba(0, 0, 0, 0.55); /* style-tokens: allow */
      cursor: pointer;
    }
    .ar-lang-dial .ar-globe {
      width: 18px;
      height: 18px;
      background: currentColor;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18'/%3E%3C/svg%3E")
        center / contain no-repeat;
    }
    .ar-lang-dial.e-speeddial-popup {
      position: fixed;
      z-index: 901 !important;
      /* Above the button, right edges aligned. */
      top: auto !important;
      left: auto !important;
      right: 16px !important;
      bottom: calc(146px + env(safe-area-inset-bottom)) !important;
    }
    .ar-lang-dial.e-speeddial-hidden {
      visibility: hidden;
    }
    .ar-lang-dial .e-speeddial-ul {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .ar-lang-dial .e-speeddial-li {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 18px;
      border: 1px solid var(--ar-nav-line);
      border-radius: var(--ar-radius-pill);
      background: var(--ar-navy);
      color: var(--ar-nav-text);
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.55); /* style-tokens: allow */
      cursor: pointer;
      pointer-events: auto;
    }
    .ar-lang-dial .e-speeddial-li:hover,
    .ar-lang-dial .e-speeddial-li.e-speeddial-li-focus {
      border-color: var(--ar-nav-text);
      color: #fff; /* style-tokens: allow */
    }
    .ar-lang-dial.e-fab:focus-visible {
      outline: 2px solid var(--ar-blue-500);
      outline-offset: 3px;
    }
    /* On narrow screens the consent banner spans the bottom: sit above it while it shows. */
    @include bp.tablet {
      body:has(app-consent-banner .cb) .ar-lang-dial.e-fab {
        bottom: calc(232px + env(safe-area-inset-bottom));
      }
      body:has(app-consent-banner .cb) .ar-lang-dial.e-speeddial-popup {
        bottom: calc(290px + env(safe-area-inset-bottom)) !important;
      }
    }
    /* On a phone the banner leaves no room above it without covering the hero buttons: the
       language button waits in the header, beside the menu button, and opens downwards. */
    @include bp.small {
      body:has(app-consent-banner .cb) .ar-lang-dial.e-fab {
        top: calc(16px + env(safe-area-inset-top));
        right: 72px;
        bottom: auto;
        min-height: 44px;
        padding: 0 14px;
        box-shadow: none;
      }
      body:has(app-consent-banner .cb) .ar-lang-dial.e-speeddial-popup {
        top: calc(68px + env(safe-area-inset-top)) !important;
        bottom: auto !important;
      }
    }
  `,
})
export class ArLanguageMenu {
  protected readonly i18n = inject(LanguageService);
  protected readonly items = APP_LANGUAGES.map((o) => ({ id: `ar-lang-${o.code}`, text: o.label }));
  protected readonly current = computed(
    () => APP_LANGUAGES.find((o) => o.code === this.i18n.lang())!.label,
  );

  /** Language names stay as written: without this "English" would itself be translated. */
  protected keepUntranslated(): void {
    document.getElementById('ar-lang-dial_popup')?.setAttribute('translate', 'no');
  }

  protected markLanguage(args: { element: HTMLElement; item: { id?: string } }): void {
    args.element.setAttribute('lang', toAppLanguage(args.item.id?.replace('ar-lang-', '')));
  }

  protected pick(args: { item: { id?: string } }): void {
    this.i18n.set(toAppLanguage(args.item.id?.replace('ar-lang-', '')));
  }
}
