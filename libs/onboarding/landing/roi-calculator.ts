import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { count, inr } from '@autoreach/core/util/format';
import { ArIcon } from '@autoreach/ui/icon';
import { LANDING_PLANS } from '@autoreach/core/plans/landing-plans';
import { ArPublicFrame } from './public-frame';
import { RoiInputs, roiEstimate, roiMessage } from './roi-logic';
import { salesChatUrl } from './sales-chat';
import { environment } from '@env/environment';

/** The plans with AI voice agents (Pro and above), as the landing page lists them. */
const VOICE_PLANS = LANDING_PLANS.filter((p) => p.name === 'Pro' || p.name === 'Enterprise');

/**
 * The public ROI calculator at /roi: a prospect's call volume and staff cost against AI call minutes and a plan. The AI rate is the
 * visitor's to enter, from what the sales team quotes; no estimate is shown without it. Everything excludes GST.
 */
@Component({
  selector: 'ar-roi-calculator',
  imports: [FormsModule, RouterLink, ArIcon, ArPublicFrame],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-public-frame>
      <div class="roi-container">
        <header class="roi-hero">
          <div class="roi-hero__glow" aria-hidden="true"></div>
          <div class="roi-hero__badge">
            <ar-icon name="sparkle" class="roi-hero__badge-icon" />
            <span>ROI ESTIMATOR</span>
          </div>
          <h1 class="roi-hero__title">What would AI voice agents save you?</h1>
          <p class="roi-hero__lede">
            Enter the calls your team takes or makes each month that an AI agent could handle:
            enquiries, service requests, AMC and renewal reminders, payment follow-ups. The estimate
            is for one month, excluding GST.
          </p>
        </header>

        <!-- Interactive Calculator Grid -->
        <div class="roi-grid">
          <!-- Left: Input Form Card -->
          <section class="roi-card roi-card--form" aria-labelledby="roi-form-heading">
            <div class="roi-card__header">
              <div class="roi-card__bar"></div>
              <h2 id="roi-form-heading" class="roi-card__title">Your call volume & staff cost</h2>
            </div>

            <form class="roi-form" (submit)="$event.preventDefault()">
              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="phone" class="ar-field__icon" />
                  Calls a month
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  name="calls"
                  [ngModel]="v().callsPerMonth"
                  (ngModelChange)="set('callsPerMonth', $event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="clock" class="ar-field__icon" />
                  Average call length (minutes)
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  max="60"
                  step="0.5"
                  name="length"
                  [ngModel]="v().averageCallMinutes"
                  (ngModelChange)="set('averageCallMinutes', $event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="user" class="ar-field__icon" />
                  A person's time per call, with notes (minutes)
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  max="120"
                  name="staffMinutes"
                  [ngModel]="v().staffMinutesPerCall"
                  (ngModelChange)="set('staffMinutesPerCall', $event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="billing" class="ar-field__icon" />
                  Cost of an hour of their time (₹)
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  name="staffCost"
                  [ngModel]="v().staffCostPerHour"
                  (ngModelChange)="set('staffCostPerHour', $event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="sparkle" class="ar-field__icon" />
                  Calls the AI handles to the end (%)
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  max="100"
                  name="share"
                  [ngModel]="v().aiHandledPercent"
                  (ngModelChange)="set('aiHandledPercent', $event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="bolt" class="ar-field__icon" />
                  AI call rate (₹ a minute, estimate)
                </span>
                <input
                  class="ar-field__input"
                  type="number"
                  min="0"
                  step="0.01"
                  name="rate"
                  placeholder="Ask our team"
                  [ngModel]="v().aiPricePerMinute"
                  (ngModelChange)="setRate($event)"
                />
              </label>

              <label class="ar-field">
                <span class="ar-field__label">
                  <ar-icon name="shield" class="ar-field__icon" />
                  Plan
                </span>
                <select
                  class="ar-field__input ar-field__select"
                  name="plan"
                  [ngModel]="plan()"
                  (ngModelChange)="plan.set($event)"
                >
                  @for (p of plans; track p.name) {
                    <option [ngValue]="p.name">
                      {{ p.name }} · {{ p.isFloor ? 'from ' : ''
                      }}{{ money(p.monthlyFeeInPaise / 100) }} a month
                    </option>
                  }
                </select>
              </label>
            </form>
          </section>

          <!-- Right: Calculated Estimate Card -->
          <section
            class="roi-card roi-card--result"
            aria-live="polite"
            aria-label="Estimate"
            [class.roi-card--has-estimate]="estimate() !== null"
          >
            @if (estimate(); as e) {
              <!-- Saving Hero Callout -->
              <div
                class="roi-result-banner"
                [class.roi-result-banner--positive]="e.monthlySaving >= 0"
                [class.roi-result-banner--negative]="e.monthlySaving < 0"
              >
                <p class="roi-result-banner__label">Estimated Net Monthly Impact</p>
                <p
                  class="roi-result-banner__figure roi__big"
                  [class.roi__loss]="e.monthlySaving < 0"
                >
                  {{ e.monthlySaving < 0 ? 'Costs' : 'Saves' }}
                  <strong class="roi-result-banner__amount">{{
                    money(abs(e.monthlySaving))
                  }}</strong>
                  a month
                </p>

                @if (e.returnMultiple !== null && e.monthlySaving >= 0) {
                  <div class="roi-multiple-pill">
                    <ar-icon name="sparkle" class="roi-multiple-pill__icon" />
                    <span>{{ e.returnMultiple }}× what the AI and plan cost</span>
                  </div>
                }
              </div>

              <!-- One string per sentence, so a translation can order the number its own way. -->
              <p class="roi-break-even">{{ breakEvenText(e.breakEvenCalls) }}</p>

              <!-- Detailed Breakdown Table -->
              <div class="roi-table-wrapper">
                <table class="roi-table">
                  <tbody>
                    <tr>
                      <th scope="row">Calls the AI handles to the end</th>
                      <td>{{ count(e.aiHandledCalls) }}</td>
                    </tr>
                    <tr>
                      <th scope="row">Staff time freed</th>
                      <td>{{ e.staffHoursSaved }} hours</td>
                    </tr>
                    <tr>
                      <th scope="row">Staff cost freed</th>
                      <td>{{ money(e.staffCostSaved) }}</td>
                    </tr>
                    <tr>
                      <th scope="row">AI minutes</th>
                      <td>{{ count(e.aiMinutes) }}</td>
                    </tr>
                    <tr>
                      <th scope="row">AI call cost</th>
                      <td>{{ money(e.aiCallCost) }}</td>
                    </tr>
                    <tr>
                      <th scope="row">Plan</th>
                      <td>{{ money(e.planFee) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Note -->
              <div class="roi-note-box">
                <p class="roi-note-box__text">
                  An estimate from your figures, excluding GST. WhatsApp and telephone charges where
                  they apply are not included. Try it on your own calls in a pilot: the AI impact
                  report shows the real numbers.
                </p>
              </div>
            } @else {
              <!-- Empty Rate Prompt -->
              <div class="roi-empty-state">
                <div class="roi-empty-state__icon">
                  <ar-icon name="bolt" />
                </div>
                <h2 class="roi-empty-state__title">Enter AI call rate</h2>
                <p class="roi-empty-state__text">
                  Enter the AI call rate to see your estimate. Our team will quote it for your call
                  volume.
                </p>
              </div>
            }

            <!-- Card Actions -->
            <div class="roi-card__actions">
              @if (sendUrl(); as url) {
                <a class="roi-btn roi-btn--secondary" [href]="url" target="_blank" rel="noopener">
                  Send this estimate on WhatsApp
                </a>
              }
              <a class="roi-btn roi-btn--primary" routerLink="/signup">
                <span>Create a workspace</span>
                <span class="roi-btn__arrow" aria-hidden="true">→</span>
              </a>
              <a class="roi-btn roi-btn--secondary" routerLink="/">See plans</a>
            </div>
          </section>
        </div>
      </div>
    </ar-public-frame>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: block;
      width: 100%;
      color: #0f172a;
      font-family: var(--ar-font-sans, system-ui, -apple-system, sans-serif);
      -webkit-font-smoothing: antialiased;
    }

    .roi-container {
      max-width: 1040px;
      margin: 0 auto;
      padding: 16px 0 48px;
    }

    /* Hero */
    .roi-hero {
      position: relative;
      padding: 32px 0 36px;
      overflow: hidden;
    }

    .roi-hero__glow {
      position: absolute;
      top: -40px;
      left: 10%;
      width: 460px;
      height: 280px;
      background: radial-gradient(
        circle,
        rgba(37, 99, 235, 0.12) 0%,
        rgba(13, 148, 136, 0.08) 50%,
        transparent 70%
      );
      filter: blur(50px);
      pointer-events: none;
      z-index: 0;
    }

    .roi-hero__badge {
      position: relative;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 5px 12px;
      border-radius: var(--ar-radius-pill);
      background: var(--ar-blue-100);
      border: 1px solid rgba(37, 99, 235, 0.25);
      color: #2563eb;
      font-size: var(--ar-fs-xs);
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 18px;
    }

    .roi-hero__badge-icon {
      color: #2563eb;
      width: 13px;
      height: 13px;
    }

    .roi-hero__title {
      position: relative;
      z-index: 1;
      margin: 0 0 16px;
      font-size: 38px;
      line-height: 1.2;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: #0f172a;
      max-width: 28ch;
      text-wrap: balance;
    }

    .roi-hero__lede {
      position: relative;
      z-index: 1;
      margin: 0;
      max-width: 68ch;
      color: #475569;
      font-size: var(--ar-fs-lg);
      line-height: 1.6;
    }

    /* Grid */
    .roi-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 28px;
      align-items: start;
      margin-top: 24px;
    }

    @include bp.tablet {
      .roi-grid {
        grid-template-columns: 1fr;
      }
    }

    /* Cards */
    .roi-card {
      background: #ffffff;
      border: 1px solid var(--ar-line-200);
      border-radius: 16px;
      padding: 30px 28px;
      box-shadow: 0 4px 16px -2px rgba(15, 23, 42, 0.04);
      display: flex;
      flex-direction: column;
      gap: 20px;
      transition: all 220ms ease;
    }

    .roi-card__header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 6px;
    }

    .roi-card__bar {
      width: 4px;
      height: 20px;
      border-radius: 2px;
      background: linear-gradient(180deg, #2563eb 0%, #0d9488 100%);
    }

    .roi-card__title {
      margin: 0;
      font-size: var(--ar-fs-xl);
      font-weight: 700;
      color: #0f172a;
    }

    /* Form & Fields */
    .roi-form {
      display: grid;
      gap: 16px;
    }

    .ar-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .ar-field__label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      color: #334155;
    }

    .ar-field__icon {
      width: 14px;
      height: 14px;
      color: #64748b;
    }

    .ar-field__input {
      width: 100%;
      height: 42px;
      padding: 0 14px;
      background: var(--ar-bg-50);
      border: 1px solid var(--ar-line-300);
      border-radius: var(--ar-radius-inset);
      font-size: var(--ar-fs-md);
      font-family: inherit;
      color: #0f172a;
      box-sizing: border-box;
      transition:
        border-color 180ms ease,
        box-shadow 180ms ease,
        background-color 180ms ease;
    }

    .ar-field__input:hover {
      border-color: #94a3b8;
      background: #ffffff;
    }

    .ar-field__input:focus {
      outline: none;
      background: #ffffff;
      border-color: #2563eb;
      box-shadow: var(--ar-focus-ring);
    }

    .ar-field__select {
      cursor: pointer;
    }

    /* Results Card */
    .roi-card--result {
      background: #ffffff;
      border: 1px solid var(--ar-line-200);
      position: sticky;
      top: 24px;
    }

    .roi-card--has-estimate {
      border-color: var(--ar-blue-200);
      box-shadow: 0 12px 32px -8px rgba(37, 99, 235, 0.1);
    }

    .roi-result-banner {
      border-radius: var(--ar-radius-modal);
      padding: 22px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      border: 1px solid transparent;
    }

    .roi-result-banner--positive {
      background: #f0fdf4;
      border-color: rgba(22, 163, 74, 0.25);
    }

    .roi-result-banner--positive .roi-result-banner__amount {
      color: #15803d;
    }

    .roi-result-banner--negative {
      background: #fef2f2;
      border-color: rgba(239, 68, 68, 0.25);
    }

    .roi-result-banner--negative .roi-result-banner__amount {
      color: #dc2626;
    }

    .roi-result-banner__label {
      margin: 0;
      font-size: var(--ar-fs-xs);
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
    }

    .roi-result-banner__figure {
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .roi-result-banner__type {
      font-size: var(--ar-fs-xl);
      font-weight: 700;
      color: #0f172a;
    }

    .roi-result-banner__amount {
      font-size: 34px;
      font-weight: 800;
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .roi-result-banner__period {
      font-size: var(--ar-fs-lg);
      font-weight: 500;
      color: #64748b;
    }

    .roi-multiple-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: var(--ar-radius-pill);
      background: #ffffff;
      border: 1px solid rgba(22, 163, 74, 0.25);
      color: #15803d;
      font-size: var(--ar-fs-xs);
      font-weight: 700;
      margin-top: 4px;
    }

    .roi-multiple-pill__icon {
      width: 13px;
      height: 13px;
    }

    /* Breakdown Table */
    .roi-table-wrapper {
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      overflow: hidden;
    }

    .roi-table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--ar-fs-sm);
    }

    .roi-table th,
    .roi-table td {
      padding: 10px 14px;
      border-bottom: 1px solid var(--ar-line-200);
    }

    .roi-table tr:last-child th,
    .roi-table tr:last-child td {
      border-bottom: none;
    }

    .roi-table th {
      text-align: left;
      font-weight: 500;
      color: #475569;
      background: var(--ar-bg-50);
    }

    .roi-table td {
      text-align: right;
      font-weight: 600;
      color: #0f172a;
      font-variant-numeric: tabular-nums;
      background: #ffffff;
    }

    .roi-break-even {
      margin: 0;
      font-size: var(--ar-fs-sm);
      line-height: 1.5;
      text-align: center;
      color: #475569;
    }

    /* Note Box */
    .roi-note-box {
      background: var(--ar-blue-100);
      border: 1px solid rgba(37, 99, 235, 0.18);
      border-radius: var(--ar-radius-card);
      padding: 12px 14px;
    }

    .roi-note-box__text {
      margin: 0;
      font-size: var(--ar-fs-xs);
      line-height: 1.55;
      color: #1e3a8a;
    }

    /* Empty state */
    .roi-empty-state {
      padding: 36px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      background: var(--ar-bg-50);
      border: 1px dashed var(--ar-line-300);
      border-radius: var(--ar-radius-modal);
    }

    .roi-empty-state__icon {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--ar-blue-100);
      color: #2563eb;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .roi-empty-state__icon ar-icon {
      width: 20px;
      height: 20px;
    }

    .roi-empty-state__title {
      margin: 0;
      font-size: var(--ar-fs-lg);
      font-weight: 700;
      color: #0f172a;
    }

    .roi-empty-state__text {
      margin: 0;
      font-size: var(--ar-fs-sm);
      line-height: 1.55;
      color: #64748b;
      max-width: 32ch;
    }

    /* Actions */
    .roi-card__actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 4px;
    }

    .roi-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 42px;
      padding: 0 20px;
      border-radius: var(--ar-radius-inset);
      font-size: var(--ar-fs-md);
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      box-sizing: border-box;
      transition: all 180ms ease;
    }

    .roi-btn__arrow {
      transition: transform 180ms ease;
    }

    .roi-btn:hover .roi-btn__arrow {
      transform: translateX(4px);
    }

    .roi-btn--primary {
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.15);
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.28);
    }

    .roi-btn--primary:hover {
      background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.4);
      transform: translateY(-2px);
    }

    .roi-btn--secondary {
      background: #ffffff;
      color: #0f172a;
      border: 1px solid var(--ar-line-300);
    }

    .roi-btn--secondary:hover {
      background: var(--ar-bg-50);
      border-color: #94a3b8;
      transform: translateY(-2px);
    }

    @include bp.small {
      .roi-hero__title {
        font-size: 28px;
      }
      .roi-card {
        padding: 22px 18px;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .roi-btn {
        transition: none !important;
        transform: none !important;
      }
    }
  `,
})
export class ArRoiCalculator {
  protected readonly plans = VOICE_PLANS;
  protected readonly plan = signal(VOICE_PLANS[0]?.name ?? 'Pro');
  protected readonly v = signal<Omit<RoiInputs, 'planFeePerMonth'>>({
    callsPerMonth: 2000,
    averageCallMinutes: 3,
    staffMinutesPerCall: 6,
    staffCostPerHour: 300,
    aiHandledPercent: 70,
    aiPricePerMinute: environment.aiCallRatePerMinute,
  });
  protected readonly estimate = computed(() => {
    const plan = VOICE_PLANS.find((p) => p.name === this.plan()) ?? VOICE_PLANS[0];
    return roiEstimate({ ...this.v(), planFeePerMonth: (plan?.monthlyFeeInPaise ?? 0) / 100 });
  });
  /** Null until there is an estimate, or when no sales number is set, so the button is hidden. */
  protected readonly sendUrl = computed(() => {
    const estimate = this.estimate();
    if (!estimate) return null;
    const inputs = { ...this.v(), planFeePerMonth: estimate.planFee };
    return salesChatUrl(environment.salesWhatsApp, roiMessage(inputs, estimate, this.plan()));
  });
  protected readonly count = count;

  constructor() {
    afterNextRender(() => document.getElementById('ar-first')?.remove());
  }

  protected set(
    key: keyof Omit<RoiInputs, 'planFeePerMonth' | 'aiPricePerMinute'>,
    value: number | string,
  ): void {
    this.v.update((v) => ({ ...v, [key]: Number(value) || 0 }));
  }

  protected setRate(value: number | string | null): void {
    const rate = value === '' || value === null ? null : Number(value);
    this.v.update((v) => ({
      ...v,
      aiPricePerMinute: rate !== null && Number.isFinite(rate) ? rate : null,
    }));
  }

  protected breakEvenText(calls: number | null): string {
    return calls === null
      ? 'On these figures, an AI call costs at least as much as the staff time it frees.'
      : `On these figures, the plan pays for itself from about ${count(calls)} calls a month.`;
  }

  protected money(rupees: number): string {
    return inr(Math.round(rupees), { paise: false });
  }

  protected abs(n: number): number {
    return Math.abs(n);
  }
}
