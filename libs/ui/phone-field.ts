import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_COUNTRIES,
  countryByIso,
  joinInternational,
  lengthProblem,
  lengthsLabel,
  nationalDigits,
  splitInternational,
} from '@autoreach/core/util/phone-countries';
import { clearProblem, showProblem } from './form-validation';

/**
 * A phone number with its country: a country dropdown and the number itself. The number must have a length its country allows
 * (10 digits in India, 8 or 9 in the UAE, and so on); a pasted +91, or the 0 dialled inside a country, is taken off. The value is the
 * whole number with its country code, "919812345678" (or "+919812345678" with `format="plus"`), and empty until a number is typed.
 *
 * The number box says what is wrong with it through the form's own checks (so a dialog's Save is stopped and the message is written
 * under the field), and also after the box is left.
 */
@Component({
  selector: 'ar-phone-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ar-field pf">
      <div class="pf__row">
        <select
          class="ar-field__input pf__country"
          [attr.aria-label]="countryLabel()"
          [disabled]="disabled()"
          (change)="setCountry($any($event.target).value)"
        >
          @for (c of countries; track c.iso) {
            <option [value]="c.iso" [selected]="c.iso === country().iso">
              {{ c.name }} (+{{ c.dial }})
            </option>
          }
        </select>
        <input
          #box
          class="ar-field__input pf__number"
          type="text"
          inputmode="tel"
          autocomplete="tel-national"
          maxlength="24"
          [attr.id]="inputId()"
          [attr.aria-label]="ariaLabel()"
          [attr.name]="name()"
          [attr.placeholder]="placeholder() || hint()"
          [required]="required()"
          [disabled]="disabled()"
          [value]="national()"
          (input)="onInput($any($event.target).value)"
          (blur)="onBlur()"
        />
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    .pf {
      width: 100%;
    }
    .pf__row {
      display: flex;
      gap: var(--ar-space-1h);
    }
    .pf__country {
      flex: 0 0 42%;
      min-width: 0;
    }
    .pf__number {
      flex: 1 1 auto;
      min-width: 0;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class ArPhoneField {
  /** The whole number with its country code, digits only ("919812345678"), or with a plus when `format` is "plus". */
  readonly value = model('');
  /** The country to start in when the value is empty or has no country code. India. */
  readonly defaultCountry = input(DEFAULT_PHONE_COUNTRY);
  readonly format = input<'digits' | 'plus'>('digits');
  readonly required = input(false);
  readonly disabled = input(false);
  readonly inputId = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly ariaLabel = input<string | null>('Phone number');
  readonly placeholder = input<string | null>(null);
  /** Write the problem under the field. A page that shows its own message for this field turns it off (the validity is still set). */
  readonly showMessage = input(true);

  protected readonly countries = PHONE_COUNTRIES;
  protected readonly countryLabel = computed(
    () => `${this.ariaLabel() ?? 'Phone number'}: country`,
  );

  private readonly iso = signal<string | null>(null);
  protected readonly national = signal('');
  protected readonly country = computed(
    () => countryByIso(this.iso() ?? this.defaultCountry()) ?? PHONE_COUNTRIES[0],
  );
  protected readonly hint = computed(() => lengthsLabel(this.country().lengths));
  /** What is wrong with the number for its country, or null. */
  readonly problem = computed(() => lengthProblem(this.country(), this.national()));

  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  private touched = false;

  constructor() {
    // The value changed from outside (a form loaded with a saved number): show its country and number.
    effect(() => {
      const outside = this.value();
      untracked(() => this.adopt(outside));
    });
    // Keep the browser's own validity in step, so a dialog's Save is stopped with the message under the field.
    effect(() => {
      const problem = this.problem();
      const el = this.box()?.nativeElement;
      if (!el) return;
      untracked(() => {
        el.setCustomValidity(problem ?? '');
        if (!problem) clearProblem(el);
        else if (this.touched && this.showMessage()) showProblem(el, problem);
      });
    });
  }

  private compose(): string {
    const digits = joinInternational(this.country(), this.national());
    return digits && this.format() === 'plus' ? `+${digits}` : digits;
  }

  private adopt(outside: string): void {
    if ((outside ?? '') === this.compose()) return;
    if (!outside) {
      this.national.set('');
      return;
    }
    // A value this field made always has its country code: digits, or with a plus. An older saved number with neither (a bare
    // "98220 12345") is a number as dialled inside the default country, not a code followed by digits.
    const international = this.format() === 'digits' || /^\s*(\+|00)/.test(outside);
    const parts = international ? splitInternational(outside) : null;
    if (parts) {
      this.iso.set(parts.country.iso);
      this.national.set(parts.national);
    } else {
      // No country code in it (an older saved number): the number as dialled inside the default country.
      this.national.set(nationalDigits(outside, this.country()));
    }
  }

  protected onInput(typed: string): void {
    this.national.set(nationalDigits(typed, this.country()));
    // The box shows the digits kept, so a pasted "+91 98123 45678" becomes 9812345678.
    const el = this.box()?.nativeElement;
    if (el && el.value !== this.national()) el.value = this.national();
    this.value.set(this.compose());
  }

  protected setCountry(iso: string): void {
    this.iso.set(iso);
    this.national.set(nationalDigits(this.national(), this.country()));
    this.value.set(this.compose());
    if (this.touched) this.onBlur();
  }

  protected onBlur(): void {
    this.touched = true;
    const el = this.box()?.nativeElement;
    const problem = this.problem();
    if (el && problem && this.showMessage()) showProblem(el, problem);
  }
}
