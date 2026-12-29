import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PermissionService } from '@abp/ng.core';
import { BillingService } from '@autoreach/api/billing/billing.service';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ArTrialNotice } from './trial-notice';

describe('trial notice', () => {
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

  function show(subscription: object | Error, mayViewBilling = true) {
    const getSubscription = vi.fn(() =>
      subscription instanceof Error ? throwError(() => subscription) : of(subscription),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: BillingService, useValue: { getSubscription } },
        { provide: PermissionService, useValue: { getGrantedPolicy: () => mayViewBilling } },
      ],
    });
    const fixture = TestBed.createComponent(ArTrialNotice);
    fixture.detectChanges();
    return { text: fixture.nativeElement.textContent as string, getSubscription };
  }

  it('says when a running trial ends and that nothing is due', () => {
    const { text } = show({ isTrial: true, currentPeriodEndUtc: inDays(14) });

    expect(text).toContain('Free trial ends on');
    expect(text).toContain("You don't need to pay anything now.");
  });

  it.each([
    ['the plan is paid for', { isTrial: false, currentPeriodEndUtc: inDays(14) }],
    ['the trial is over', { isTrial: true, currentPeriodEndUtc: inDays(-1) }],
    ['the subscription cannot be read', new Error('403')],
  ])('shows nothing when %s', (_, subscription) => {
    expect(show(subscription).text.trim()).toBe('');
  });

  it('does not ask for the subscription without permission to view billing', () => {
    const { text, getSubscription } = show(
      { isTrial: true, currentPeriodEndUtc: inDays(14) },
      false,
    );

    expect(text.trim()).toBe('');
    expect(getSubscription).not.toHaveBeenCalled();
  });
});
