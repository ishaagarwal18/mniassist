import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { checkPolicy } from '@autoreach/core/auth/permission';
import { PlanService } from '@autoreach/core/services/plan.service';

/** The three kinds of template, each with the permission that opened it before they were brought together. */
export const TEMPLATE_TABS = [
  { label: 'WhatsApp', route: '/templates', permission: 'AutoReach.Templates', feature: undefined },
  {
    label: 'SMS',
    route: '/templates/sms',
    permission: 'AutoReach.Channels.Manage',
    feature: 'Sms',
  },
  {
    label: 'Email',
    route: '/templates/email',
    permission: 'AutoReach.TextTemplates',
    feature: undefined,
  },
] as const;

/** The tab strip shared by the WhatsApp, SMS and Email template pages. A tab shows only to people who may open it. */
@Component({
  selector: 'ar-template-tabs',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="tt" aria-label="Template types">
      @for (t of tabs(); track t.route) {
        <a
          class="tt__tab"
          [routerLink]="t.route"
          routerLinkActive="tt__tab--on"
          [routerLinkActiveOptions]="{ exact: true }"
          >{{ t.label }}</a
        >
      }
    </nav>
  `,
  styles: `
    .tt {
      display: flex;
      gap: var(--ar-space-1);
      padding: 0 var(--ar-space-6);
      border-bottom: 1px solid var(--ar-line-200);
      background: var(--ar-white);
    }
    .tt__tab {
      padding: var(--ar-space-2h) var(--ar-space-4);
      border-bottom: 2px solid transparent;
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-sm);
      font-weight: 600;
      text-decoration: none;
    }
    .tt__tab:hover {
      color: var(--ar-ink-900);
    }
    .tt__tab--on {
      border-bottom-color: var(--ar-blue-500);
      color: var(--ar-blue-600, #2165f5);
    }
  `,
})
export class ArTemplateTabs {
  private readonly permissions = inject(PermissionService);
  private readonly plan = inject(PlanService);

  protected readonly tabs = computed(() => {
    this.plan.features();
    return TEMPLATE_TABS.filter(
      (t) => checkPolicy(t.permission, this.permissions) && !this.plan.isSwitchedOff(t.feature),
    );
  });
}
