import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import {
  APP_LANGUAGES,
  LanguageService,
  toAppLanguage,
} from '@autoreach/core/i18n/language.service';

/**
 * The landing header's language menu: a native select, so it takes one small slot at any width and
 * works with a keyboard and a phone's own picker. Each language is written in its own script.
 */
@Component({
  selector: 'ar-language-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="lang" translate="no">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
      </svg>
      <select [attr.aria-label]="i18n.t('Language')" (change)="pick($event)">
        @for (o of options; track o.code) {
          <option [value]="o.code" [attr.lang]="o.code" [selected]="i18n.lang() === o.code">
            {{ o.label }}
          </option>
        }
      </select>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      min-height: 36px;
      padding-left: var(--ar-space-2h);
      border: 1px solid var(--ar-nav-line);
      border-radius: var(--ar-radius-pill);
      color: var(--ar-nav-text);
    }
    svg {
      stroke: currentColor;
      stroke-width: 1.6;
    }
    select {
      min-height: 34px;
      padding: 0 var(--ar-space-1h) 0 0;
      border: 0;
      border-radius: var(--ar-radius-pill);
      background: transparent;
      color: inherit;
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      cursor: pointer;
    }
    option {
      background: var(--ar-navy);
      color: var(--ar-nav-text);
    }
    .lang:hover,
    .lang:focus-within {
      border-color: var(--ar-nav-text);
    }
    @media (pointer: coarse) {
      .lang,
      select {
        min-height: 44px;
      }
    }
  `,
})
export class ArLanguageMenu {
  protected readonly i18n = inject(LanguageService);
  protected readonly options = APP_LANGUAGES;

  protected pick(event: Event): void {
    this.i18n.set(toAppLanguage((event.target as HTMLSelectElement).value));
  }
}
