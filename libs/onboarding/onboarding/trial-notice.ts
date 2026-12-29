import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PermissionService } from '@abp/ng.core';
import { BillingService } from '@autoreach/api/billing/billing.service';
import { catchError, of } from 'rxjs';

/**
 * Tells a new workspace how long its free trial runs and that nothing is due yet. Shows nothing once the
 * trial is over or paid for, and nothing to someone who cannot see billing.
 */
@Component({
  selector: 'ar-trial-notice',
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (endsOn(); as date) {
      <p class="trial" role="status">
        <strong
          ><span>Free trial ends on</span>
          <span translate="no">{{ date | date: 'd MMM y' }}</span></strong
        >
        <span>You don't need to pay anything now. Choose a plan any time from Billing.</span>
        <a routerLink="/billing">See billing</a>
      </p>
    }
  `,
  styles: `
    .trial {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 12px;
      margin: 0 0 12px;
      padding: 10px 14px;
      border: 1px solid var(--ar-line);
      border-radius: var(--ar-radius-control);
      background: var(--ar-surface);
      font-size: var(--ar-fs-md);
    }
  `,
})
export class ArTrialNotice {
  private readonly subscription = toSignal(
    inject(PermissionService).getGrantedPolicy('AutoReach.Billing')
      ? inject(BillingService)
          .getSubscription({ skipHandleError: true })
          .pipe(catchError(() => of(null)))
      : of(null),
  );

  protected readonly endsOn = computed(() => {
    const s = this.subscription();
    const end = s?.isTrial && s.currentPeriodEndUtc ? new Date(s.currentPeriodEndUtc) : null;
    return end && end.getTime() > Date.now() ? end : null;
  });
}
