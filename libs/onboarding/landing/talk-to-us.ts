import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { RestService } from '@abp/ng.core';
import { firstValueFrom } from 'rxjs';

import { environment } from '@env/environment';
import { trackEvent } from '@autoreach/core/util/analytics';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArCaptcha } from '@autoreach/ui/captcha';
import { ArPublicFrame } from './public-frame';
import { salesChatUrl } from './sales-chat';

const INTERESTS = ['WhatsApp API', 'CRM', 'Reseller', 'Distributor', 'OEM manufacturer'];

/** "Talk to us": a public enquiry form. The API emails the team and posts to the sales WhatsApp inbox. */
@Component({
  selector: 'ar-talk-to-us',
  imports: [ArPublicFrame, ArCaptcha],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <div class="tt">
        @if (state() === 'done') {
          <div class="card" role="status">
            <h1>Thank you, {{ name().trim() }}</h1>
            <p>We have your enquiry and will contact you soon.</p>
          </div>
        } @else {
          <form class="card" novalidate (submit)="submit($event)">
            <h1>Talk to us</h1>
            <p>Tell us a little about yourself and we will get back to you.</p>
            <label>
              <span>Name *</span>
              <input autocomplete="name" maxlength="100" [value]="name()" (input)="name.set(value($event))" />
            </label>
            <label>
              <span>Phone number *</span>
              <input type="tel" autocomplete="tel" maxlength="20" placeholder="+91 98765 43210"
                [value]="phone()" (input)="phone.set(value($event))" />
            </label>
            <label>
              <span>Company (optional)</span>
              <input autocomplete="organization" maxlength="150" [value]="company()" (input)="company.set(value($event))" />
            </label>
            <label>
              <span>I am interested in *</span>
              <select [value]="interest()" (change)="interest.set(value($event))">
                <option value="">Choose one</option>
                @for (i of interests; track i) {
                  <option [value]="i">{{ i }}</option>
                }
              </select>
            </label>
            <ar-captcha #captcha (required)="captchaRequired.set($event)" (token)="captchaToken.set($event)" />
            @if (error(); as e) {
              <p class="err" role="alert">{{ e }}</p>
            }
            @if (fallback(); as url) {
              <a class="wa" [href]="url" target="_blank" rel="noopener">Send it on WhatsApp instead</a>
            }
            <button type="submit" [disabled]="state() === 'sending'">
              {{ state() === 'sending' ? 'Sending…' : 'Send enquiry' }}
            </button>
          </form>
        }
      </div>
    </ar-public-frame>
  `,
  styles: `
    .tt { display: flex; justify-content: center; padding: clamp(24px, 6vw, 72px) 16px; }
    .card { display: grid; gap: 14px; width: min(520px, 100%); box-sizing: border-box; padding: clamp(20px, 4vw, 36px);
      background: var(--ar-white); color: var(--ar-ink-900); border: 1px solid var(--ar-line-200); border-radius: 18px; box-shadow: 0 24px 60px -36px var(--ar-navy); }
    h1, p { margin: 0; }
    label { display: grid; gap: 6px; font-weight: 600; color: var(--ar-ink-900); }
    input, select { width: 100%; min-width: 0; box-sizing: border-box; min-height: 44px; padding: 8px 12px; font: inherit;
      font-weight: 400; color: var(--ar-ink-900); background: var(--ar-white); border: 1px solid var(--ar-line-300); border-radius: var(--ar-radius-inset); }
    input:focus-visible, select:focus-visible, button:focus-visible { outline: 2px solid var(--ar-primary); outline-offset: 1px; }
    button { min-height: 46px; border: 0; border-radius: 99px; font: inherit; font-weight: 700; color: var(--ar-inverse-fg); cursor: pointer;
      background: linear-gradient(100deg, var(--ar-blue-600), var(--ar-ai-fill)); }
    button:disabled { opacity: 0.6; cursor: default; }
    .err { color: var(--ar-red-600); }
    .wa { color: var(--ar-green-600); font-weight: 600; }
  `,
})
export class ArTalkToUs {
  private readonly rest = inject(RestService);
  private readonly captcha = viewChild<ArCaptcha>('captcha');

  protected readonly interests = INTERESTS;
  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly company = signal('');
  protected readonly interest = signal('');
  protected readonly captchaRequired = signal(false);
  protected readonly captchaToken = signal<string | null>(null);
  protected readonly state = signal<'idle' | 'sending' | 'done'>('idle');
  protected readonly error = signal<string | null>(null);
  protected readonly fallback = signal<string | null>(null);

  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    const body = {
      name: this.name().trim(),
      phoneNumber: this.phone().replace(/[\s\-().]/g, ''),
      company: this.company().trim() || null,
      interest: this.interest(),
      captchaToken: this.captchaToken(),
    };
    const problem = !body.name
      ? 'Enter your name.'
      : !/^\+?\d{10,15}$/.test(body.phoneNumber)
        ? 'Enter a valid phone number, with 10 to 15 digits.'
        : !body.interest
          ? 'Choose what you are interested in.'
          : this.captchaRequired() && !body.captchaToken
            ? 'Complete the check above.'
            : null;
    this.error.set(problem);
    if (problem) return;

    this.state.set('sending');
    this.fallback.set(null);
    try {
      await firstValueFrom(
        this.rest.request<typeof body, void>(
          { method: 'POST', url: '/api/auto-reach/', body },
          { apiName: 'AutoReach', skipHandleError: true },
        ),
      );
      this.state.set('done');
      trackEvent('generate_lead', { method: 'talk_to_us' });
    } catch (e: unknown) {
      this.state.set('idle');
      // A missing endpoint answers 404, whose standard text talks about deleted records.
      this.error.set(
        (e as { status?: number }).status === 404
          ? 'Online enquiries are not available yet. Please contact us another way.'
          : readApiError(e, 'We could not send your enquiry. Please try again.'),
      );
      const text = `Enquiry\nName: ${body.name}\nPhone: ${body.phoneNumber}\nCompany: ${body.company ?? '-'}\nInterested in: ${body.interest}`;
      this.fallback.set(salesChatUrl(environment.salesWhatsApp, text));
      this.captcha()?.reset();
      this.captchaToken.set(null);
    }
  }
}