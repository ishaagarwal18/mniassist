import { ArPhoneField } from '@autoreach/ui/phone-field';
import { phoneProblem } from '@autoreach/core/util/phone-countries';
import { toInternationalDigits } from '@autoreach/core/util/phone-digits';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import {
  PublicSignedInDto,
  ReorderPublicService,
} from '@autoreach/api/reorder/reorder-public.service';
import { apiMessage } from '@autoreach/platform';
import { sessionKeyFor, writeSession } from './reorder-logic';
import { ArPasswordField } from '@autoreach/ui';
import { ArState } from '@autoreach/ui/state';

type Step = 'loading' | 'unavailable' | 'sign-in' | 'code';

/**
 * A workspace's password sign-in page for the spares re-order portal (/reorder/{code}). A customer the distributor knows signs in with
 * their WhatsApp number and password, or gets a code on WhatsApp to set one, and lands on the same page their personal link opens.
 */
@Component({
  selector: 'ar-reorder-sign-in',
  imports: [ArState, ArPasswordField, ArPhoneField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="si">
      @switch (step()) {
        @case ('loading') {
          <ar-state [loading]="true" />
        }
        @case ('unavailable') {
          <section class="si__card">
            <h1 class="si__title">This page isn't available</h1>
            <p class="si__soft">
              Ask your supplier on WhatsApp for your re-order link, or for the right sign-in
              address.
            </p>
          </section>
        }
        @case ('sign-in') {
          <section class="si__card">
            @if (heading()) {
              <p class="si__eyebrow">{{ heading() }}</p>
            }
            <h1 class="si__title">Sign in to re-order spares</h1>
            @if (intro()) {
              <p class="si__soft">{{ intro() }}</p>
            }
            <form class="si__form" (submit)="$event.preventDefault(); signIn()">
              <label for="si-phone">WhatsApp number</label>
              <ar-phone-field
                inputId="si-phone"
                format="plus"
                ariaLabel="WhatsApp number"
                [showMessage]="false"
                [value]="phone()"
                (valueChange)="phone.set($event)"
              />
              <label for="si-password">Password</label>
              <ar-password-field>
                <input
                  id="si-password"
                  type="password"
                  autocomplete="current-password"
                  [value]="password()"
                  (input)="password.set($any($event.target).value)"
                />
              </ar-password-field>
              @if (problem(); as p) {
                <p class="si__bad" role="alert">{{ p }}</p>
              }
              <button
                type="submit"
                class="si__btn"
                [disabled]="busy() || !phone().trim() || !password()"
              >
                {{ busy() ? 'Signing in…' : 'Sign in' }}
              </button>
            </form>
            <button type="button" class="si__link" [disabled]="busy()" (click)="toCode()">
              First time, or forgot your password? Get a code on WhatsApp
            </button>
          </section>
        }
        @case ('code') {
          <section class="si__card">
            <h1 class="si__title">Set your password</h1>
            @if (!codeSent()) {
              <p class="si__soft">
                We'll send a code to your WhatsApp. Use the number your supplier knows you by.
              </p>
              <form class="si__form" (submit)="$event.preventDefault(); sendCode()">
                <label for="si-phone2">WhatsApp number</label>
                <ar-phone-field
                  inputId="si-phone2"
                  format="plus"
                  ariaLabel="WhatsApp number"
                  [showMessage]="false"
                  [value]="phone()"
                  (valueChange)="phone.set($event)"
                />
                @if (problem(); as p) {
                  <p class="si__bad" role="alert">{{ p }}</p>
                }
                <button type="submit" class="si__btn" [disabled]="busy() || !phone().trim()">
                  {{ busy() ? 'Sending…' : 'Send code' }}
                </button>
              </form>
            } @else {
              <p class="si__soft">{{ codeNote() }}</p>
              <form class="si__form" (submit)="$event.preventDefault(); setPassword()">
                <label for="si-code">Code from WhatsApp</label>
                <input
                  id="si-code"
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  maxlength="6"
                  [value]="code()"
                  (input)="code.set($any($event.target).value)"
                />
                <label for="si-new"
                  >New password
                  <span class="si__soft">(8 or more characters, a letter and a number)</span></label
                >
                <ar-password-field>
                  <input
                    id="si-new"
                    type="password"
                    autocomplete="new-password"
                    [value]="password()"
                    (input)="password.set($any($event.target).value)"
                  />
                </ar-password-field>
                @if (problem(); as p) {
                  <p class="si__bad" role="alert">{{ p }}</p>
                }
                <button
                  type="submit"
                  class="si__btn"
                  [disabled]="busy() || code().trim().length < 6 || password().length < 8"
                >
                  {{ busy() ? 'Saving…' : 'Set password and continue' }}
                </button>
              </form>
            }
            <button type="button" class="si__link" [disabled]="busy()" (click)="toSignIn()">
              Back to sign in
            </button>
          </section>
        }
      }
    </main>
  `,
  styles: `
    :host {
      --si-ink: var(--ar-ink-900);
      --si-soft: var(--ar-ink-500);
      --si-line: var(--ar-line-300);
      --si-card: var(--ar-white);
      --si-bg: var(--ar-bg-100);
      --si-accent: var(--ar-blue-600);
      --si-on-accent: #ffffff;
      --si-bad: var(--ar-red-600);
      display: block;
      min-height: 100%;
      background: var(--si-bg);
      color: var(--si-ink);
      font:
        400 var(--ar-fs-lg)/1.5 'IBM Plex Sans',
        system-ui,
        sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      :host {
        --si-ink: #e6edf5;
        --si-soft: #a6b4c5;
        --si-line: #1d3654;
        --si-card: #10263d;
        --si-bg: var(--ar-navy);
        --si-accent: #6ea2ff;
        --si-on-accent: var(--ar-navy);
        --si-bad: #ff8b7e;
      }
    }
    .si {
      max-width: 440px;
      margin: 0 auto;
      padding: var(--ar-space-10) var(--ar-space-4);
    }
    .si__card {
      background: var(--si-card);
      border: 1px solid var(--si-line);
      border-radius: var(--ar-radius-modal);
      padding: var(--ar-space-6) var(--ar-space-5);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
    }
    .si__eyebrow {
      margin: 0;
      font:
        600 var(--ar-fs-xs)/1 'IBM Plex Mono',
        monospace;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--si-accent);
    }
    .si__title {
      margin: 0;
      font:
        700 24px/1.2 'IBM Plex Sans Condensed',
        'IBM Plex Sans',
        sans-serif;
    }
    .si__soft {
      margin: 0;
      color: var(--si-soft);
      font-size: var(--ar-fs-md);
    }
    .si__form {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1h);
    }
    .si__form label {
      font-weight: 600;
      font-size: var(--ar-fs-md);
      margin-top: var(--ar-space-1h);
    }
    .si__form input {
      font: inherit;
      padding: var(--ar-space-2h) var(--ar-space-3);
      border: 1px solid var(--si-line);
      border-radius: var(--ar-radius-inset);
      background: var(--si-bg);
      color: var(--si-ink);
    }
    .si__btn {
      margin-top: var(--ar-space-2h);
      font:
        600 var(--ar-fs-lg) 'IBM Plex Sans',
        sans-serif;
      padding: var(--ar-space-3);
      border: 0;
      border-radius: var(--ar-radius-inset);
      background: var(--si-accent);
      color: var(--si-on-accent);
      cursor: pointer;
    }
    .si__btn:disabled {
      opacity: 0.55;
      cursor: default;
    }
    .si__link {
      border: 0;
      background: none;
      color: var(--si-accent);
      font:
        500 var(--ar-fs-md) 'IBM Plex Sans',
        sans-serif;
      cursor: pointer;
      padding: var(--ar-space-1) 0;
      text-align: left;
    }
    .si__bad {
      margin: var(--ar-space-1) 0 0;
      color: var(--si-bad);
      font-weight: 500;
    }
    :focus-visible {
      outline: 2px solid var(--si-accent);
      outline-offset: 2px;
    }
  `,
})
export class ArReorderSignIn {
  private readonly api = inject(ReorderPublicService);
  private readonly router = inject(Router);
  private readonly code_ = inject(ActivatedRoute).snapshot.paramMap.get('code') ?? '';

  protected readonly step = signal<Step>('loading');
  protected readonly heading = signal<string | null>(null);
  protected readonly intro = signal<string | null>(null);
  protected readonly phone = signal('');
  protected readonly password = signal('');
  protected readonly code = signal('');
  protected readonly codeSent = signal(false);
  protected readonly codeNote = signal('');
  protected readonly busy = signal(false);
  protected readonly problem = signal<string | null>(null);

  constructor() {
    void this.start();
  }

  private async start(): Promise<void> {
    try {
      const page = await firstValueFrom(this.api.openSignIn(this.code_));
      this.heading.set(page.heading ?? null);
      this.intro.set(page.intro ?? null);
      this.step.set('sign-in');
    } catch {
      this.step.set('unavailable');
    }
  }

  protected toCode(): void {
    this.problem.set(null);
    this.password.set('');
    this.codeSent.set(false);
    this.step.set('code');
  }

  protected toSignIn(): void {
    this.problem.set(null);
    this.password.set('');
    this.step.set('sign-in');
  }

  /** The number has the length its country allows; says so in the page's own message line. */
  private phoneIsWrong(): boolean {
    const issue = phoneProblem(toInternationalDigits(this.phone()));
    this.problem.set(issue);
    return issue !== null;
  }

  protected async signIn(): Promise<void> {
    if (this.phoneIsWrong()) return;
    await this.run(
      () => this.api.signIn(this.code_, this.phone().trim(), this.password()),
      "That number and password don't match. Try again, or get a code to set a new password.",
    );
  }

  protected async sendCode(): Promise<void> {
    if (this.phoneIsWrong()) return;
    this.busy.set(true);
    this.problem.set(null);
    try {
      const sent = await firstValueFrom(this.api.sendSignInCode(this.code_, this.phone().trim()));
      this.codeNote.set(`${sent.message} It works for ${sent.validForMinutes} minutes.`);
      this.codeSent.set(true);
    } catch (e: unknown) {
      this.problem.set(apiMessage(e, "The code couldn't be sent. Try again in a minute."));
    } finally {
      this.busy.set(false);
    }
  }

  protected async setPassword(): Promise<void> {
    await this.run(
      () =>
        this.api.setPasswordWithCode(
          this.code_,
          this.phone().trim(),
          this.code().replace(/\D/g, ''),
          this.password(),
        ),
      "That code isn't right or has expired. Get a new one.",
    );
  }

  /** Signs in (or sets a password) and opens the customer's page with the session already started. */
  private async run(
    call: () => ReturnType<ReorderPublicService['signIn']>,
    fallback: string,
  ): Promise<void> {
    this.busy.set(true);
    this.problem.set(null);
    try {
      const signedIn: PublicSignedInDto = await firstValueFrom(call());
      writeSession(sessionKeyFor(signedIn.token), signedIn.session);
      await this.router.navigate(['/r', signedIn.token]);
    } catch (e: unknown) {
      this.problem.set(apiMessage(e, fallback));
    } finally {
      this.busy.set(false);
    }
  }
}
