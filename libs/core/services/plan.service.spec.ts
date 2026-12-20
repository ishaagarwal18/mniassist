import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { BillingService } from '@autoreach/api/billing/billing.service';
import { CurrentUserService } from './current-user.service';
import { PlanService } from './plan.service';

function setup(options: { host: boolean; auth: boolean }) {
  const requests: number[] = [];
  TestBed.configureTestingModule({
    providers: [
      {
        provide: CurrentUserService,
        useValue: {
          isAuthenticated: () => options.auth,
          isHostAdmin: () => options.host,
          tenantId: signal('t1'),
        },
      },
      {
        provide: BillingService,
        useValue: {
          getPlanUsage: () => {
            requests.push(1);
            return of({ plan: 2, features: ['Sms'], disabledFeatures: ['WhatsApp'] });
          },
        },
      },
    ],
  });
  return { service: TestBed.inject(PlanService), requests };
}

describe('PlanService WhatsApp calls', () => {
  it('reads as switched off on a plan that does not include them, and on when it does', async () => {
    // The stubbed plan has Sms only: no WhatsApp calls, as on Starter.
    const { service } = setup({ host: false, auth: true });
    await service.whenLoaded();
    expect(service.isSwitchedOff('WhatsAppCalls')).toBe(true);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CurrentUserService,
          useValue: {
            isAuthenticated: () => true,
            isHostAdmin: () => false,
            tenantId: signal('t1'),
          },
        },
        {
          provide: BillingService,
          useValue: {
            getPlanUsage: () => of({ plan: 1, features: ['WhatsAppCalls'], disabledFeatures: [] }),
          },
        },
      ],
    });
    const growth = TestBed.inject(PlanService);
    await growth.whenLoaded();
    expect(growth.isSwitchedOff('WhatsAppCalls')).toBe(false);
  });
});

describe('PlanService.whenLoaded', () => {
  it('resolves once the plan answer is in, with the switched-off names ready to read', async () => {
    const { service } = setup({ host: false, auth: true });

    await service.whenLoaded();

    expect(service.loaded()).toBe(true);
    expect(service.isSwitchedOff('WhatsApp')).toBe(true);
    expect(service.isSwitchedOff('Sms')).toBe(false);
  });

  it('does not wait for the host, who is never switched off, or for a signed-out visitor', async () => {
    for (const options of [
      { host: true, auth: true },
      { host: false, auth: false },
    ]) {
      TestBed.resetTestingModule();
      const { requests, service } = setup(options);
      await service.whenLoaded();
      expect(requests.length).toBe(0);
    }
  });
});
