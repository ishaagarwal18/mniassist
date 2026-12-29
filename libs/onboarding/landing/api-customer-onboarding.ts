import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { trackEvent } from '@autoreach/core/util/analytics';
import { readApiError } from '@autoreach/core/util/api-error';
import {
  ApiCustomerOnboardingService,
  ApiCustomerNumberSource,
  API_CUSTOMER_ONBOARDING_TERMS_VERSION,
} from '@autoreach/api/registration';
import { ArButton } from '@autoreach/ui/button';
import { ArCaptcha } from '@autoreach/ui/captcha';
import { ArAuthShell } from '@autoreach/platform';

@Component({
  selector: 'ar-api-customer-onboarding',
  imports: [ArButton, ArCaptcha, ArAuthShell, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-auth-shell>
      @if (receipt(); as r) {
        <h1 class="api-onboard__title">Request received</h1>
        <p class="api-onboard__copy">
          Our WhatsApp API team will review your use case and number setup. This request does not
          activate messaging or create an API key.
        </p>
        <p class="api-onboard__reference">
          Reference: <code>{{ r.reference }}</code>
        </p>
        <p class="api-onboard__copy">
          If your number is with another provider, keep that service active until we agree on
          eligibility, cutover timing, and a recovery plan.
        </p>
      } @else {
        <h1 class="api-onboard__title">WhatsApp API access</h1>
        <p class="api-onboard__copy">
          Connect your own application to WhatsApp. You do not need an MNI Assist application
          workspace. Tell us about your business, use case, and number so we can prepare onboarding.
        </p>

        @if (error(); as message) {
          <p class="api-onboard__error" role="alert">{{ message }}</p>
        }

        <form class="api-onboard__form" (submit)="submit($event)">
          <label
            >Business name<input
              class="ar-field__input"
              required
              maxlength="128"
              autocomplete="organization"
              [value]="businessName()"
              (input)="businessName.set(value($event))"
          /></label>
          <label
            >Contact name<input
              class="ar-field__input"
              required
              maxlength="128"
              autocomplete="name"
              [value]="contactName()"
              (input)="contactName.set(value($event))"
          /></label>
          <label
            >Business email<input
              class="ar-field__input"
              type="email"
              required
              maxlength="256"
              autocomplete="email"
              [value]="email()"
              (input)="email.set(value($event))"
          /></label>
          <label
            >Country code<input
              class="ar-field__input"
              required
              minlength="2"
              maxlength="2"
              placeholder="IN"
              [value]="countryCode()"
              (input)="countryCode.set(value($event).toUpperCase())"
          /></label>

          <label
            >WhatsApp number setup
            <select
              class="ar-field__input"
              [value]="numberSource()"
              (change)="numberSource.set(+$any($event.target).value)"
            >
              <option [value]="NumberSource.NewNumber">I need a new number</option>
              <option [value]="NumberSource.ExistingCloudApi">Already on WhatsApp Cloud API</option>
              <option [value]="NumberSource.WhatsAppBusinessApp">
                Currently on WhatsApp Business app
              </option>
              <option [value]="NumberSource.OtherProvider">
                Currently served by another provider (BSP)
              </option>
            </select>
          </label>

          @if (
            numberSource() === NumberSource.OtherProvider ||
            numberSource() === NumberSource.WhatsAppBusinessApp
          ) {
            <div class="api-onboard__note">
              <p>
                Already have an MNI Assist workspace? You can move the number yourself with Migrate
                a number; you will be asked to sign in first.
              </p>
              @if (numberSource() === NumberSource.OtherProvider) {
                <p>
                  It takes the number off your current provider as soon as it completes, so use this
                  request instead if you want us to plan the cutover with you.
                </p>
              } @else {
                <p>
                  It takes the number off the WhatsApp Business app as soon as it completes, so use
                  this request instead if you want us to plan the cutover with you.
                </p>
              }
              <a routerLink="/channels/migrate">Open Migrate a number</a>
            </div>
          }
          @if (numberSource() === NumberSource.OtherProvider) {
            <label
              >Current provider<input
                class="ar-field__input"
                required
                maxlength="128"
                [value]="providerName()"
                (input)="providerName.set(value($event))"
            /></label>
          }
          @if (numberSource() !== NumberSource.NewNumber) {
            <label
              >WhatsApp number (optional)<input
                class="ar-field__input"
                type="tel"
                maxlength="16"
                placeholder="+919876543210"
                [value]="phoneNumber()"
                (input)="phoneNumber.set(value($event))"
            /></label>
          }

          <label
            >Expected monthly message volume
            <select
              class="ar-field__input"
              [value]="monthlyVolume()"
              (change)="monthlyVolume.set(value($event))"
            >
              <option value="under-1000">Under 1,000</option>
              <option value="1000-10000">1,000–10,000</option>
              <option value="10000-100000">10,000–100,000</option>
              <option value="over-100000">Over 100,000</option>
            </select>
          </label>
          <label
            >What will your application use WhatsApp for?
            <textarea
              class="ar-field__input api-onboard__textarea"
              required
              minlength="10"
              maxlength="1000"
              [value]="useCase()"
              (input)="useCase.set(value($event))"
            ></textarea>
          </label>

          <ar-captcha (required)="captchaRequired.set($event)" (token)="captchaToken.set($event)" />
          <label class="api-onboard__consent">
            <input
              type="checkbox"
              [checked]="consent()"
              (change)="consent.set($any($event.target).checked)"
            />
            <span
              >I agree to be contacted about API onboarding and acknowledge that messaging is not
              enabled until setup and review are complete.</span
            >
          </label>
          <button
            ar-button
            type="submit"
            variant="primary"
            [disabled]="busy() || !consent() || (captchaRequired() && !captchaToken())"
          >
            {{ busy() ? 'Submitting…' : 'Request API onboarding' }}
          </button>
        </form>
      }
    </ar-auth-shell>
  `,
  styles: `
    .api-onboard__title {
      margin: 0 0 8px;
      font: 650 26px/1.2 var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .api-onboard__copy {
      margin: 0 0 14px;
      color: var(--ar-ink-600);
      font: 400 var(--ar-fs-sm)/1.55 var(--ar-font-sans);
    }
    .api-onboard__form {
      display: grid;
      gap: 12px;
    }
    .api-onboard__form label {
      display: grid;
      gap: 5px;
      color: var(--ar-ink-700);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .api-onboard__textarea {
      min-height: 88px;
      resize: vertical;
    }
    .api-onboard__consent {
      display: flex !important;
      grid-template-columns: auto 1fr;
      align-items: start;
      gap: 8px !important;
      font-weight: 400 !important;
    }
    .api-onboard__consent input {
      margin-top: 3px;
    }
    .api-onboard__note {
      margin: 0;
      color: var(--ar-ink-600);
      font: 400 var(--ar-fs-sm)/1.55 var(--ar-font-sans);
    }
    .api-onboard__note p {
      margin: 0 0 6px;
    }
    .api-onboard__note a {
      color: var(--ar-ink-900);
      text-decoration: underline;
    }
    .api-onboard__error {
      color: var(--ar-red-600);
    }
    .api-onboard__reference {
      padding: 12px;
      background: var(--ar-blue-100);
      border-radius: var(--ar-radius-inset);
      overflow-wrap: anywhere;
    }
  `,
})
export class ArApiCustomerOnboarding {
  private readonly api = inject(ApiCustomerOnboardingService);
  private readonly captcha = viewChild<ArCaptcha>(ArCaptcha);
  protected readonly NumberSource = ApiCustomerNumberSource;
  protected readonly businessName = signal('');
  protected readonly contactName = signal('');
  protected readonly email = signal('');
  protected readonly countryCode = signal('IN');
  protected readonly useCase = signal('');
  protected readonly monthlyVolume = signal('under-1000');
  protected readonly numberSource = signal(ApiCustomerNumberSource.NewNumber);
  protected readonly providerName = signal('');
  protected readonly phoneNumber = signal('');
  protected readonly consent = signal(false);
  protected readonly captchaRequired = signal(true);
  protected readonly captchaToken = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly receipt = signal<{ reference: string; status: string } | null>(null);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      this.receipt.set(
        await firstValueFrom(
          this.api.submit({
            businessName: this.businessName().trim(),
            contactName: this.contactName().trim(),
            email: this.email().trim(),
            countryCode: this.countryCode().trim().toUpperCase(),
            useCase: this.useCase().trim(),
            expectedMonthlyVolume: this.monthlyVolume(),
            numberSource: this.numberSource(),
            existingProviderName: this.providerName().trim() || undefined,
            phoneNumber: this.phoneNumber().trim() || undefined,
            termsVersion: API_CUSTOMER_ONBOARDING_TERMS_VERSION,
            captchaToken: this.captchaToken(),
            acceptTerms: this.consent(),
          }),
        ),
      );
      trackEvent('generate_lead', { method: 'api_onboarding' });
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'Your request could not be submitted. Please try again.'));
      if (this.captchaRequired()) this.captcha()?.reset();
    } finally {
      this.busy.set(false);
    }
  }
}
