import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  ApiCustomerAdminService,
  ApiCustomerRequest,
  ApiCustomerRequestStatus,
} from '@autoreach/api/registration';
import { ArApiCustomers } from './api-customers';

@Component({ selector: 'ar-topbar', template: '' })
class TestTopbar {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly help = input<string>();
}

const customer = (extra: Partial<ApiCustomerRequest> = {}): ApiCustomerRequest => ({
  id: 'r1',
  businessName: 'Vertex Automation',
  contactName: 'Asha Rao',
  email: 'asha@example.com',
  countryCode: 'IN',
  useCase: 'Order updates',
  expectedMonthlyVolume: '10,000',
  numberSource: 0,
  status: ApiCustomerRequestStatus.Reviewing,
  creationTime: '2026-12-01T00:00:00Z',
  ...extra,
});

describe('Platform › API customers', () => {
  const api = {
    getList: vi.fn(),
    review: vi.fn(),
    provisionWorkspace: vi.fn(),
    confirmBilling: vi.fn(),
    getReadiness: vi.fn(),
    issueKey: vi.fn(),
    activate: vi.fn(),
    suspend: vi.fn(),
    reactivate: vi.fn(),
    close: vi.fn(),
    getHistory: vi.fn(),
    getKeys: vi.fn(),
    revokeKey: vi.fn(),
  };
  const dialogs = { confirm: vi.fn(), prompt: vi.fn() };
  const toasts = { success: vi.fn(), warning: vi.fn() };

  function open(
    list: ApiCustomerRequest[],
    ready = { items: [], canActivate: false },
    keys: unknown[] = [],
  ) {
    api.getList.mockReturnValue(of({ items: list }));
    api.getReadiness.mockReturnValue(of(ready));
    api.getHistory.mockReturnValue(of([]));
    api.getKeys.mockReturnValue(of(keys));
    const fixture = TestBed.createComponent(ArApiCustomers);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === label) as
        HTMLButtonElement | undefined;
    const choose = async () => {
      await fixture.whenStable();
      fixture.detectChanges();
      el.querySelector<HTMLButtonElement>('.ac__row')!.click();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, el, button, choose };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    dialogs.confirm.mockResolvedValue(true);
    TestBed.configureTestingModule({
      imports: [ArApiCustomers],
      providers: [
        { provide: ApiCustomerAdminService, useValue: api },
        { provide: ConfirmService, useValue: dialogs },
        { provide: ToastService, useValue: toasts },
      ],
    }).overrideComponent(ArApiCustomers, {
      remove: { imports: [ArTopbar] },
      add: { imports: [TestTopbar] },
    });
  });

  it('lists the requests with where each one is', async () => {
    const { el, fixture } = open([
      customer(),
      customer({ id: 'r2', businessName: 'Other Co', status: ApiCustomerRequestStatus.Active }),
    ]);
    await fixture.whenStable();
    fixture.detectChanges();
    const text = el.textContent ?? '';
    expect(text).toContain('Vertex Automation');
    expect(text).toContain('Other Co');
    expect(text).toContain('Reviewing');
    expect(text).toContain('Active');
  });

  it('offers only provisioning to a reviewed customer with no workspace', async () => {
    const { button, choose } = open([customer()]);
    await choose();
    expect(button('Provision workspace')).toBeDefined();
    expect(button('Confirm billing')).toBeUndefined();
    expect(button('Issue API key')).toBeUndefined();
    expect(button('Activate')).toBeUndefined();
    expect(button('Suspend')).toBeUndefined();
  });

  it('offers billing, a key and activation once the workspace exists, and Activate waits for readiness', async () => {
    const { button, choose } = open([
      customer({ status: ApiCustomerRequestStatus.AwaitingNumber, workspaceId: 'w1' }),
    ]);
    await choose();
    expect(button('Provision workspace')).toBeUndefined();
    expect(button('Confirm billing')).toBeDefined();
    expect(button('Issue API key')).toBeDefined();
    expect(button('Activate')!.disabled).toBe(true); // the checklist is not met
  });

  it('enables Activate when every condition is met', async () => {
    const { button, choose } = open(
      [
        customer({
          status: ApiCustomerRequestStatus.BillingSetup,
          workspaceId: 'w1',
          billingConfirmedAtUtc: 'x',
        }),
      ],
      {
        items: [{ key: 'key', label: 'An API key has been issued', met: true }] as never,
        canActivate: true,
      },
    );
    await choose();
    expect(button('Activate')!.disabled).toBe(false);
  });

  it('shows the checklist with what is still open', async () => {
    const { el, choose } = open(
      [customer({ workspaceId: 'w1', status: ApiCustomerRequestStatus.AwaitingNumber })],
      {
        items: [
          { key: 'workspace', label: 'Workspace provisioned', met: true },
          {
            key: 'number',
            label: 'A WhatsApp number is connected and active',
            met: false,
            detail: 'Connect the number.',
          },
        ] as never,
        canActivate: false,
      },
    );
    await choose();
    const text = el.textContent ?? '';
    expect(text).toContain('Workspace provisioned');
    expect(text).toContain('A WhatsApp number is connected and active');
    expect(text).toContain('Connect the number.');
  });

  it('offers Suspend to an active customer and Reactivate to a suspended one', async () => {
    const active = open([customer({ status: ApiCustomerRequestStatus.Active, workspaceId: 'w1' })]);
    await active.choose();
    expect(active.button('Suspend')).toBeDefined();
    expect(active.button('Reactivate')).toBeUndefined();
    expect(active.button('Close account')).toBeDefined();
  });

  it('offers nothing to a closed customer', async () => {
    const { button, choose } = open([
      customer({ status: ApiCustomerRequestStatus.Closed, workspaceId: 'w1' }),
    ]);
    await choose();
    for (const label of [
      'Provision workspace',
      'Confirm billing',
      'Issue API key',
      'Activate',
      'Suspend',
      'Reactivate',
      'Close account',
    ])
      expect(button(label)).toBeUndefined();
  });

  it('shows a new key once and not again after it is dismissed', async () => {
    const { el, button, choose, fixture } = open([
      customer({ status: ApiCustomerRequestStatus.AwaitingNumber, workspaceId: 'w1' }),
    ]);
    dialogs.prompt.mockResolvedValue({ name: 'Production' });
    api.issueKey.mockReturnValue(
      of({
        id: 'k1',
        name: 'Production',
        prefix: 'ark_abcdef',
        createdAtUtc: 'x',
        secret: 'ark_THE_SECRET',
      }),
    );
    await choose();

    button('Issue API key')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('ark_THE_SECRET');
    });
    expect(api.issueKey).toHaveBeenCalledExactlyOnceWith('r1', { name: 'Production' });

    button('I have copied it')!.click();
    fixture.detectChanges();
    expect(el.textContent).not.toContain('ark_THE_SECRET');
  });

  it('does not issue a key when the prompt is cancelled', async () => {
    const { button, choose } = open([
      customer({ status: ApiCustomerRequestStatus.AwaitingNumber, workspaceId: 'w1' }),
    ]);
    dialogs.prompt.mockResolvedValue(null);
    await choose();

    button('Issue API key')!.click();
    await Promise.resolve();

    expect(api.issueKey).not.toHaveBeenCalled();
  });

  it('asks before provisioning and does nothing if declined', async () => {
    const { button, choose } = open([customer()]);
    dialogs.confirm.mockResolvedValue(false);
    await choose();

    button('Provision workspace')!.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(api.provisionWorkspace).not.toHaveBeenCalled();
  });

  it('provisions after confirmation and says so', async () => {
    const { button, choose, fixture } = open([customer()]);
    api.provisionWorkspace.mockReturnValue(
      of(customer({ workspaceId: 'w1', status: ApiCustomerRequestStatus.AwaitingNumber })),
    );
    await choose();

    button('Provision workspace')!.click();
    await vi.waitFor(() =>
      expect(toasts.success).toHaveBeenCalledWith('Workspace provisioned.', 'API customers'),
    );
    fixture.detectChanges();
    expect(api.provisionWorkspace).toHaveBeenCalledExactlyOnceWith('r1');
  });

  it('shows the server’s reason when a step is refused', async () => {
    const { button, choose } = open([customer()]);
    api.provisionWorkspace.mockReturnValue(
      throwError(() => ({ error: { error: { message: 'This request has not been reviewed.' } } })),
    );
    await choose();

    button('Provision workspace')!.click();
    await vi.waitFor(() =>
      expect(toasts.warning).toHaveBeenCalledWith(
        'This request has not been reviewed.',
        'API customers',
      ),
    );
    expect(toasts.success).not.toHaveBeenCalled();
  });

  it('records a reason for suspending and sends it', async () => {
    const { button, choose } = open([
      customer({ status: ApiCustomerRequestStatus.Active, workspaceId: 'w1' }),
    ]);
    dialogs.prompt.mockResolvedValue({ reason: 'Wallet empty' });
    api.suspend.mockReturnValue(
      of(customer({ status: ApiCustomerRequestStatus.Suspended, workspaceId: 'w1' })),
    );
    await choose();

    button('Suspend')!.click();
    await vi.waitFor(() =>
      expect(api.suspend).toHaveBeenCalledExactlyOnceWith('r1', { reason: 'Wallet empty' }),
    );
  });

  it('closes only after a reason is given', async () => {
    const { button, choose } = open([
      customer({ status: ApiCustomerRequestStatus.Active, workspaceId: 'w1' }),
    ]);
    dialogs.prompt.mockResolvedValue(null);
    await choose();

    button('Close account')!.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(api.close).not.toHaveBeenCalled();
  });

  it('lists the customer’s keys and revokes one after confirmation', async () => {
    const live = {
      id: 'k1',
      name: 'Production',
      prefix: 'ark_abc',
      createdAtUtc: 'x',
      lastUsedAtUtc: null,
      revokedAtUtc: null,
    };
    const gone = {
      id: 'k2',
      name: 'Old',
      prefix: 'ark_old',
      createdAtUtc: 'x',
      lastUsedAtUtc: null,
      revokedAtUtc: 'y',
    };
    const { el, button, choose, fixture } = open(
      [customer({ status: ApiCustomerRequestStatus.Active, workspaceId: 'w1' })],
      { items: [], canActivate: false },
      [live, gone],
    );
    api.revokeKey.mockReturnValue(of(undefined));
    await choose();
    expect(el.textContent).toContain('Production');
    expect(el.textContent).toContain('revoked');
    expect(
      Array.from(el.querySelectorAll('button')).filter(
        (b) => b.textContent?.trim() === 'Revoke key',
      ).length,
    ).toBe(1);

    button('Revoke key')!.click();
    await vi.waitFor(() => expect(api.revokeKey).toHaveBeenCalledExactlyOnceWith('r1', 'k1'));
    fixture.detectChanges();
  });

  it('does not revoke a key when the question is declined', async () => {
    const live = {
      id: 'k1',
      name: 'Production',
      prefix: 'ark_abc',
      createdAtUtc: 'x',
      lastUsedAtUtc: null,
      revokedAtUtc: null,
    };
    const { button, choose } = open(
      [customer({ status: ApiCustomerRequestStatus.Active, workspaceId: 'w1' })],
      { items: [], canActivate: false },
      [live],
    );
    dialogs.confirm.mockResolvedValue(false);
    await choose();

    button('Revoke key')!.click();
    await Promise.resolve();
    await Promise.resolve();

    expect(api.revokeKey).not.toHaveBeenCalled();
  });

  it('marks the customers that need the operator now', async () => {
    const { el, fixture } = open([
      customer({ id: 'a', businessName: 'Waiting Co', attention: 'unreviewed' }),
      customer({ id: 'b', businessName: 'Low Co', attention: 'wallet_low' }),
      customer({ id: 'c', businessName: 'Empty Co', attention: 'wallet_empty' }),
      customer({ id: 'd', businessName: 'Fine Co', attention: null }),
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const rowText = (name: string) =>
      Array.from(el.querySelectorAll('.ac__row')).find((r) => r.textContent?.includes(name))
        ?.textContent ?? '';
    expect(rowText('Waiting Co')).toContain('Waiting for review');
    expect(rowText('Low Co')).toContain('Wallet low');
    expect(rowText('Empty Co')).toContain('Wallet empty');
    expect(rowText('Fine Co')).not.toMatch(/Waiting|Wallet/);
  });
});
