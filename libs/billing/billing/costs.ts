import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';

import { CostOverviewDto, CostOverviewService } from '@autoreach/api/billing/cost-overview.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { CampaignService } from '@autoreach/api/campaigns';
import { ReportPeriodStore, changeOf } from '@autoreach/core/util/report-period.store';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { count, inr } from '@autoreach/core/util/format';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArCard, ArStatTile, StatTone } from '@autoreach/ui';
import { ArPeriodPicker } from '@autoreach/ui/period-picker';
import {
  aiFeatureLabel,
  aiUseNote,
  budgetNote,
  dailyBars,
  runwayNote,
  runwayTone,
  shareOf,
} from './costs.logic';
import { rupeesToPaise } from './meta-invoice-logic';
import { categoryLabel } from './rate-history-card';

/**
 * Billing › Costs: where the workspace's money goes. What it was charged for messages in the period, against the period before,
 * what is driving it (by day, message type, number and campaign), what it would have cost but did not, and how long the wallet
 * lasts at the current pace. The plan fee is paid separately, so it is shown beside the message spend, not added to it.
 */
@Component({
  selector: 'ar-costs',
  imports: [RouterLink, ArTopbar, ArBanner, ArButton, ArCard, ArStatTile, ArPeriodPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './costs.scss',
  template: `
    <ar-topbar
      title="Costs"
      [subtitle]="period.label()"
      help="What you were charged for WhatsApp messages in this period, what drove it, and how long your wallet lasts. Your plan fee is billed separately."
    >
      <ar-period-picker />
      <a ar-button variant="primary" routerLink="/billing/top-up" icon="plus">Top up wallet</a>
    </ar-topbar>

    <div class="co ar-scroll">
      @if (data.error()) {
        <ar-banner tone="bad">The costs could not be loaded. Try again in a moment.</ar-banner>
      }
      @if (lowWallet(); as w) {
        <ar-banner [tone]="w.tone">{{ w.text }}</ar-banner>
      }

      @if (view(); as v) {
        <section class="co__tiles">
          @for (t of tiles(); track t.label) {
            <ar-stat-tile [label]="t.label" [value]="t.value" [note]="t.note" [tone]="t.tone" />
          }
        </section>

        @if (v.messageCount === 0) {
          <ar-card heading="Nothing sent in this period">
            <p class="co__muted">
              No messages were charged between these dates. Pick another period above.
            </p>
          </ar-card>
        } @else {
          @if (v.advice.length > 0) {
            <ar-card heading="Ways to spend less">
              <ul class="co__advice">
                @for (a of v.advice; track a.kind + a.title) {
                  <li>
                    <strong>{{ a.title }}</strong>
                    <p class="co__muted">{{ a.text }}</p>
                  </li>
                }
              </ul>
              <a ar-button variant="ghost" routerLink="/billing">Review your plan</a>
            </ar-card>
          }

          <ar-card heading="Monthly message budget">
            @if (canSetBudget()) {
              <button card-actions ar-button variant="ghost" type="button" (click)="editBudget()">
                {{ v.budget.budgetInPaise > 0 ? 'Change budget' : 'Set a budget' }}
              </button>
            }
            @if (v.budget.budgetInPaise > 0) {
              <div
                class="co__meter"
                role="progressbar"
                [attr.aria-valuenow]="v.budget.percentUsed"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-label]="'Monthly message budget used'"
              >
                <div
                  class="co__meter-fill"
                  [class.co__meter-fill--warn]="v.budget.level === 2"
                  [class.co__meter-fill--bad]="v.budget.level === 3"
                  [style.width.%]="meterWidth(v.budget.percentUsed)"
                ></div>
              </div>
              <p class="co__muted">{{ budgetText() }}</p>
            } @else {
              <p class="co__muted">
                No budget set. Set the most you want to be charged for messages in a month, and
                campaigns will pause instead of going past it. Replies, one-time codes and reminders
                already set up are never held back.
              </p>
            }
          </ar-card>

          <ar-card heading="AI use this month">
            <p class="co__muted">{{ aiText() }}</p>
            @if (v.ai.byFeature.length > 0) {
              <table class="co__table">
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th class="n">Uses</th>
                  </tr>
                </thead>
                <tbody>
                  @for (f of v.ai.byFeature; track f.feature) {
                    <tr>
                      <td>{{ aiLabel(f.feature) }}</td>
                      <td class="n">{{ count(f.calls) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
            <p class="co__muted">
              AI is part of your plan and is not charged to your wallet. This shows what it was used
              for.
            </p>
          </ar-card>

          <ar-card heading="Spend each day">
            <div class="co__bars" role="img" [attr.aria-label]="'Message spend for each day'">
              @for (b of bars(); track b.day) {
                <div
                  class="co__bar"
                  [style.height.%]="b.height"
                  [title]="
                    dayLabel(b.day) +
                    ': ' +
                    money(b.billedInPaise) +
                    ', ' +
                    b.messageCount +
                    ' messages'
                  "
                ></div>
              }
            </div>
            <p class="co__muted">
              {{ money(v.averageDailySpendInPaise) }} a day on average over the last 14 days.
            </p>
          </ar-card>

          <div class="co__split">
            <ar-card heading="By message type">
              <table class="co__table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th class="n">Messages</th>
                    <th class="n">Charged</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of v.byCategory; track c.category) {
                    <tr>
                      <td>
                        {{ label(c.category) }}
                        @if (c.freeMessageCount > 0) {
                          <span class="co__muted">· {{ count(c.freeMessageCount) }} free</span>
                        }
                      </td>
                      <td class="n">{{ count(c.messageCount) }}</td>
                      <td class="n">{{ money(c.billedInPaise) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </ar-card>

            <ar-card heading="By WhatsApp number">
              <table class="co__table">
                <thead>
                  <tr>
                    <th>Number</th>
                    <th class="n">Messages</th>
                    <th class="n">Charged</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of v.byChannel; track c.channelId) {
                    <tr>
                      <td>{{ c.name }}</td>
                      <td class="n">{{ count(c.messageCount) }}</td>
                      <td class="n">{{ money(c.billedInPaise) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </ar-card>
          </div>

          <ar-card heading="What drove the spend">
            <table class="co__table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th class="n">Messages</th>
                  <th class="n">Charged</th>
                  <th class="n">Share</th>
                </tr>
              </thead>
              <tbody>
                @for (c of v.byCampaign; track c.campaignId ?? 'none') {
                  <tr>
                    <td>{{ campaignName(c.campaignId) }}</td>
                    <td class="n">{{ count(c.messageCount) }}</td>
                    <td class="n">{{ money(c.billedInPaise) }}</td>
                    <td class="n">{{ share(c.billedInPaise) }}%</td>
                  </tr>
                }
              </tbody>
            </table>
            <p class="co__muted">
              The ten campaigns that cost most. “Replies, automations and API” is everything sent
              outside a campaign.
            </p>
          </ar-card>

          <ar-card heading="Your plan">
            <p class="co__muted">
              Your plan fee is {{ money(v.subscriptionFeeInPaise) }} a month, billed separately and
              not counted in the figures above. Messages are paid from your wallet.
            </p>
          </ar-card>
        }
      }
    </div>
  `,
})
export class ArCosts {
  protected readonly period = inject(ReportPeriodStore);
  private readonly api = inject(CostOverviewService);
  private readonly campaignApi = inject(CampaignService);

  /** Names for the campaign ids in the cost breakdown (the billing screen reads them from the API, not from the campaigns module's store). */
  private readonly campaigns = rxResource({
    stream: () =>
      this.campaignApi
        .getList({ skipCount: 0, maxResultCount: 100 })
        .pipe(map((p) => p.items ?? [])),
    defaultValue: [],
  });

  protected readonly data = rxResource({
    params: () => this.period.range(),
    stream: ({ params }) => this.api.get(params.fromUtc, params.toUtc).pipe(map((d) => d)),
  });

  protected readonly view = computed<CostOverviewDto | null>(() =>
    this.data.hasValue() ? this.data.value() : null,
  );

  private readonly permissions = inject(PermissionService);
  private readonly dialogs = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  protected readonly canSetBudget = grantedPolicy('AutoReach.Billing.ManagePlan', this.permissions);

  protected readonly budgetText = computed(() => {
    const b = this.view()?.budget;
    return b ? budgetNote(b.spentThisMonthInPaise, b.budgetInPaise, b.percentUsed, b.level) : '';
  });

  protected readonly aiLabel = aiFeatureLabel;
  protected readonly aiText = computed(() => {
    const a = this.view()?.ai;
    return a ? aiUseNote(a.callsThisMonth, a.monthlyCap) : '';
  });

  protected meterWidth(percent: number): number {
    return Math.max(0, Math.min(100, percent));
  }

  protected async editBudget(): Promise<void> {
    const current = this.view()?.budget.budgetInPaise ?? 0;
    const v = await this.dialogs.prompt({
      title: 'Monthly message budget',
      message:
        'The most you want to be charged for messages in a month, before GST. Campaigns pause when it is reached. Enter 0 for no limit.',
      fields: [
        {
          key: 'amount',
          label: 'Budget (₹)',
          value: current > 0 ? String(current / 100) : '',
          required: true,
        },
      ],
      confirmText: 'Save budget',
    });
    if (!v) return;
    const paise = rupeesToPaise(v['amount']);
    if (paise === null) {
      this.toast.warning('Enter the budget in rupees, for example 25,000.');
      return;
    }
    try {
      await firstValueFrom(this.api.setBudget(paise));
      this.toast.success(paise > 0 ? 'Monthly budget saved.' : 'Monthly budget removed.');
      this.data.reload();
    } catch (e) {
      this.toast.error(readApiError(e, 'The budget could not be saved.'));
    }
  }

  protected readonly bars = computed(() => {
    const v = this.view();
    return v ? dailyBars(v.daily, v.periodStartUtc, v.periodEndUtc) : [];
  });

  protected readonly tiles = computed(() => {
    const v = this.view();
    if (!v) return [];
    const change = changeOf(v.messageSpendInPaise, v.previousMessageSpendInPaise, {
      higherIsBetter: false,
    });
    const tiles: { label: string; value: string; note: string | null; tone: StatTone }[] = [
      {
        label: 'Spent on messages',
        value: inr(v.messageSpendInPaise),
        note: change ? `${change.text} on the period before` : null,
        tone: change?.good == null ? 'neutral' : change.good ? 'good' : 'bad',
      },
      {
        label: 'Messages sent',
        value: count(v.messageCount),
        note: `${count(v.previousMessageCount)} in the period before`,
        tone: 'neutral',
      },
      {
        label: 'Free messages',
        value: count(v.freeMessageCount),
        note: v.avoidedChargeInPaise > 0 ? `Saved about ${inr(v.avoidedChargeInPaise)}` : null,
        tone: 'good',
      },
    ];
    if (v.projectedMonthEndSpendInPaise != null) {
      tiles.push({
        label: 'On track for this month',
        value: inr(v.projectedMonthEndSpendInPaise),
        note: 'At the pace so far',
        tone: 'neutral',
      });
    }
    tiles.push({
      label: 'Wallet balance',
      value: inr(v.walletBalanceInPaise),
      note: runwayNote(v.walletDaysLeft, v.averageDailySpendInPaise),
      tone: runwayTone(v.walletDaysLeft),
    });
    return tiles;
  });

  protected readonly lowWallet = computed(() => {
    const days = this.view()?.walletDaysLeft;
    if (days == null || days > 7) return null;
    return {
      tone: days <= 3 ? ('bad' as const) : ('warn' as const),
      text:
        days <= 3
          ? 'Your wallet may run out within days at this pace. Top up so messages keep going out.'
          : 'Your wallet will last about a week at this pace. Consider topping up.',
    };
  });

  protected readonly money = (paise: number) => inr(paise);
  protected readonly count = count;
  protected readonly label = categoryLabel;

  protected share(paise: number): number {
    return shareOf(paise, this.view()?.messageSpendInPaise ?? 0);
  }

  protected campaignName(id: string | null | undefined): string {
    if (!id) return 'Replies, automations and API';
    return this.campaigns.value().find((c) => c.id === id)?.name ?? 'A deleted campaign';
  }

  protected dayLabel(day: string): string {
    return new Date(day + 'T00:00:00Z').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  }
}
