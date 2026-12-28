import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PermissionService } from '@abp/ng.core';

import { checkPolicy } from '@autoreach/core/auth/permission';
import { showsInMenu } from '@autoreach/layout/nav-access.guard';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArIcon, IconName } from '@autoreach/ui';

export interface ReportLink {
  readonly title: string;
  readonly route: string;
  readonly icon: IconName;
  readonly description: string;
  readonly permission?: string;
}

export interface ReportGroup {
  readonly heading: string;
  readonly reports: readonly ReportLink[];
}

export const REPORT_GROUPS: readonly ReportGroup[] = [
  {
    heading: 'Sales and marketing',
    reports: [
      {
        title: 'Analytics',
        route: '/analytics',
        icon: 'analytics',
        description:
          'Messages, spend, delivery and first-reply time against the period before; template and agent performance; how enquiries convert.',
        permission: 'AutoReach.Analytics',
      },
      {
        title: 'Campaign results',
        route: '/analytics/campaigns',
        icon: 'campaign',
        description:
          'Each campaign from send to sale: replies, enquiries, value won and cost per enquiry.',
        permission: 'AutoReach.Analytics',
      },
      {
        title: 'Ad attribution',
        route: '/analytics/ads',
        icon: 'analytics',
        description: 'Which Click-to-WhatsApp ads start chats that become enquiries and orders.',
        permission: 'AutoReach.Analytics',
      },
      {
        title: 'Forecast',
        route: '/forecast',
        icon: 'analytics',
        description: 'Expected sales for the coming months from the open pipeline, against target.',
        permission: 'AutoReach.Pipeline',
      },
      {
        title: 'OEM pricing reports',
        route: '/oem/reports',
        icon: 'analytics',
        description: 'Claims, margin recovered and special prices, by OEM.',
        permission: 'AutoReach.Spa.Reports',
      },
      {
        title: 'AI impact report',
        route: '/calls/ai-impact',
        icon: 'phone',
        description: 'What your AI voice agents did, what it cost and the staff time it saved.',
        permission: 'AutoReach.Analytics',
      },
    ],
  },
  {
    heading: 'Stock and money',
    reports: [
      {
        title: 'Business reports',
        route: '/reports/business',
        icon: 'document',
        description:
          'Stock value, turnover, ABC and idle parts; collections, time to pay and what customers owe.',
        permission: 'AutoReach.Inventory || AutoReach.Payments',
      },
      {
        title: 'Account health',
        route: '/account-health',
        icon: 'account-health',
        description: 'Which customers are buying less, paying late or going quiet.',
        permission: 'AutoReach.Contacts',
      },
      {
        title: 'Stock planning',
        route: '/stock/planning',
        icon: 'machine',
        description: 'What to order now, and what will run out before the next delivery.',
        permission: 'AutoReach.Inventory',
      },
      {
        title: 'Contract renewals',
        route: '/renewals',
        icon: 'refresh',
        description: 'Contracts coming up for renewal and the revenue at stake.',
        permission: 'AutoReach.Renewals',
      },
      {
        title: 'Billing reports',
        route: '/billing/reports',
        icon: 'analytics',
        description: 'Project orders: billed, unbilled, retention and guarantees.',
        permission: 'AutoReach.ProjectBilling.Reports',
      },
    ],
  },
  {
    heading: 'Service and installed machines',
    reports: [
      {
        title: 'Spares due',
        route: '/spares',
        icon: 'spares-due',
        description:
          'Spare parts the installed machines are due for, so they can be quoted before they are needed.',
        permission: 'AutoReach.InstalledBase',
      },
    ],
  },
  {
    heading: 'Your own views',
    reports: [
      {
        title: 'Custom dashboards',
        route: '/analytics/dashboards',
        icon: 'analytics',
        description: 'The numbers you care about on one page, for you or the whole team.',
        permission: 'AutoReach.Analytics',
      },
      {
        title: 'Scheduled reports',
        route: '/settings/reports',
        icon: 'clock',
        description:
          'A daily, weekly or monthly summary by email, WhatsApp or in-app, with the full report as a PDF.',
        permission: 'AutoReach.Analytics',
      },
      {
        title: 'My exports',
        route: '/reports/exports',
        icon: 'download',
        description: 'Exports you asked for, built in the background and kept for seven days.',
        permission: 'AutoReach.Analytics || AutoReach.AuditLogs',
      },
    ],
  },
];

/**
 * Every report in one place, grouped by the question it answers. Only the reports the
 * signed-in person may open are listed.
 */
@Component({
  selector: 'ar-reports-hub',
  imports: [RouterLink, ArTopbar, ArIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Reports"
      subtitle="Every report in one place"
      help="All of the app's reports, grouped by what they answer. The period you pick on one report carries over to the next."
    />
    <div class="rh ar-scroll">
      @for (g of groups(); track g.heading) {
        <section class="rh__group">
          <h2 class="rh__h">{{ g.heading }}</h2>
          <div class="rh__grid">
            @for (r of g.reports; track r.route) {
              <a class="rh__card" [routerLink]="r.route">
                <span class="rh__icon"><ar-icon [name]="r.icon" [size]="18" /></span>
                <span class="rh__body">
                  <span class="rh__title">{{ r.title }}</span>
                  <span class="rh__desc">{{ r.description }}</span>
                </span>
              </a>
            }
          </div>
        </section>
      } @empty {
        <p class="rh__empty">You do not have access to any reports. Ask a workspace admin.</p>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
    }
    .rh {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: var(--ar-space-4h) var(--ar-space-6) var(--ar-space-8);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-6);
    }
    .rh__h {
      margin: 0 0 var(--ar-space-2h);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--ar-ink-500);
    }
    .rh__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: var(--ar-space-3);
    }
    .rh__card {
      display: flex;
      gap: var(--ar-space-3);
      padding: var(--ar-space-3h) var(--ar-space-4);
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      box-shadow: var(--ar-shadow-card);
      text-decoration: none;
      color: inherit;
      transition: border-color 0.12s ease;
    }
    .rh__card:hover,
    .rh__card:focus-visible {
      border-color: var(--ar-primary);
    }
    .rh__icon {
      flex: none;
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: var(--ar-radius-inset);
      background: var(--ar-line-100, var(--ar-line-200));
      color: var(--ar-primary);
    }
    .rh__body {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
      min-width: 0;
    }
    .rh__title {
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .rh__desc {
      font: 400 var(--ar-fs-xs)/1.45 var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .rh__empty {
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    @include bp.phone {
      .rh {
        padding: var(--ar-space-3h) var(--ar-space-4) var(--ar-space-6);
      }
    }
  `,
})
export class ArReportsHub {
  private readonly permissions = inject(PermissionService);
  private readonly plans = inject(PlanService);
  private readonly account = inject(CurrentUserService);

  /** Only reports this person may open, by the same rule as the menu (role, plan and feature). */
  protected readonly groups = computed(() => {
    this.account.permissionState();
    this.plans.features();
    return REPORT_GROUPS.map((g) => ({
      heading: g.heading,
      reports: g.reports.filter(
        (r) =>
          checkPolicy(r.permission, this.permissions) &&
          showsInMenu(r.route, this.permissions, this.plans, this.account),
      ),
    })).filter((g) => g.reports.length > 0);
  });
}
