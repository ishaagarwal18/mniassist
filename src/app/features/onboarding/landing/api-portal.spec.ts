import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ToastService } from '@autoreach/core/ui/toast.service';
import { ApiCustomerPortalService, PortalOverview } from '@autoreach/api/registration';
import { ArAuthShell } from '../../platform/account/auth-shell';
import { ArApiPortal } from './api-portal';

@Component({ selector: 'ar-auth-shell', template: '<ng-content />' })
class TestShell {}

const overview = (extra: Partial<PortalOverview> = {}): PortalOverview => ({
  businessName: 'Portal Co',
  status: 'active',
  statusMessage: null,
  canSend: true,
  canManageKeys: true,
  numbers: [
    {
      displayPhoneNumber: '+91 98765 00001',
      verifiedName: 'Portal Co',
      quality: 'green',
      state: 'active',
      throughputMps: 80,
      isCoexistence: false,
    },
  ],
  wallet: { balanceInPaise: 250000, availableInPaise: 250000, transactions: [] },
  usage: {
    fromUtc: 'x',
    toUtc: 'y',
    billableMessages: 12,
    totalBilledInPaise: 4800,
    categories: [],
    byKey: [],
  },
  keys: [
    {
      id: 'k1',
      name: 'Production',
      prefix: 'ark_abc123',
      createdAtUtc: '2026-12-01T00:00:00Z',
      lastUsedAtUtc: null,
      revokedAtUtc: null,
    },
  ],
  webhooks: [],
  invoices: [],
  ...extra,
});

describe('API portal', () => {
  const api = {
    requestCode: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    getOverview: vi.fn(),
    createKey: vi.fn(),
    revokeKey: vi.fn(),
    downloadInvoice: vi.fn(),
    startTopUp: vi.fn(),
    completeTopUp: vi.fn(),
    createWebhook: vi.fn(),
    setWebhookEnabled: vi.fn(),
    deleteWebhook: vi.fn(),
  };
  const toasts = { success: vi.fn(), warning: vi.fn() };

  function create() {
    const fixture = TestBed.createComponent(ArApiPortal);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === label) as
        HTMLButtonElement | undefined;
    const type = (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    return { fixture, el, button, type };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [ArApiPortal],
      providers: [
        { provide: ApiCustomerPortalService, useValue: api },
        { provide: ToastService, useValue: toasts },
      ],
    }).overrideComponent(ArApiPortal, {
      remove: { imports: [ArAuthShell] },
      add: { imports: [TestShell] },
    });
  });

  afterEach(() => sessionStorage.clear());

  it('starts at sign-in and asks only for the contact email', () => {
    const { el } = create();
    expect(el.textContent).toContain('Contact email');
    expect(el.textContent).not.toContain('Wallet');
    expect(api.getOverview).not.toHaveBeenCalled();
  });

  it('asks for a code and moves to the code step whether or not the address has an account', async () => {
    api.requestCode.mockReturnValue(of(undefined));
    const { fixture, el, button, type } = create();
    type('input[type=email]', '  asha@example.com ');

    button('Email me a code')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api.requestCode).toHaveBeenCalledExactlyOnceWith('asha@example.com');
    expect(el.textContent).toContain('If that address belongs to an account');
    expect(el.textContent).toContain('Six-digit code');
  });

  it('signs in with the code, keeps the session for the tab and shows the account', async () => {
    api.requestCode.mockReturnValue(of(undefined));
    api.signIn.mockReturnValue(of({ token: 'tok-1', expiresAtUtc: 'x' }));
    api.getOverview.mockReturnValue(of(overview()));
    const { fixture, el, button, type } = create();
    type('input[type=email]', 'asha@example.com');
    button('Email me a code')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    type('input.ap__code', '123456');

    button('Sign in')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('Portal Co');
    });

    expect(api.signIn).toHaveBeenCalledExactlyOnceWith('asha@example.com', '123456');
    expect(api.getOverview).toHaveBeenCalledWith('tok-1');
    expect(sessionStorage.getItem('ar-api-portal-session')).toBe('tok-1');
    expect(el.textContent).toContain('₹2,500'); // the wallet, in rupees
    expect(el.textContent).toContain('12 billable messages');
    expect(el.textContent).toContain('+91 98765 00001');
    expect(el.textContent).toContain('ark_abc123…');
  });

  it('does not offer Sign in until the code is six digits', async () => {
    api.requestCode.mockReturnValue(of(undefined));
    const { fixture, button, type } = create();
    type('input[type=email]', 'asha@example.com');
    button('Email me a code')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    type('input.ap__code', '12345');
    expect(button('Sign in')!.disabled).toBe(true);
    type('input.ap__code', '123456');
    expect(button('Sign in')!.disabled).toBe(false);
  });

  it('shows the server’s reason for a code that is refused', async () => {
    api.requestCode.mockReturnValue(of(undefined));
    api.signIn.mockReturnValue(
      throwError(() => ({ error: { error: { message: 'That code is not valid.' } } })),
    );
    const { fixture, el, button, type } = create();
    type('input[type=email]', 'asha@example.com');
    button('Email me a code')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    type('input.ap__code', '123456');

    button('Sign in')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('That code is not valid.');
    });
    expect(sessionStorage.getItem('ar-api-portal-session')).toBeNull();
  });

  it('opens straight on the account when a session is kept for this tab', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-kept');
    api.getOverview.mockReturnValue(of(overview()));
    const { fixture, el } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('Portal Co');
    });
    expect(api.getOverview).toHaveBeenCalledWith('tok-kept');
  });

  it('returns to sign-in, saying why, when the kept session has ended', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-old');
    api.getOverview.mockReturnValue(
      throwError(() => ({
        error: { error: { message: 'Your session has ended. Sign in again.' } },
      })),
    );
    const { fixture, el } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('Your session has ended. Sign in again.');
    });
    expect(el.textContent).toContain('Contact email');
    expect(sessionStorage.getItem('ar-api-portal-session')).toBeNull();
  });

  it('shows a new key once and not again after it is dismissed', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(of(overview()));
    api.createKey.mockReturnValue(
      of({
        id: 'k2',
        name: 'Staging',
        prefix: 'ark_new',
        createdAtUtc: 'x',
        secret: 'ark_THE_SECRET_VALUE',
      }),
    );
    const { fixture, el, button, type } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('Make a key');
    });
    type('input[maxlength="128"]', 'Staging');

    button('Make a key')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('ark_THE_SECRET_VALUE');
    });
    expect(api.createKey).toHaveBeenCalledExactlyOnceWith('tok-1', 'Staging');

    button('I have copied it')!.click();
    fixture.detectChanges();
    expect(el.textContent).not.toContain('ark_THE_SECRET_VALUE');
  });

  it('says why a suspended account is quiet and offers no new key', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(
      of(
        overview({
          status: 'suspended',
          statusMessage: 'Sending is paused on this account.',
          canSend: false,
          canManageKeys: false,
        }),
      ),
    );
    const { fixture, el, button } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('Sending is paused on this account.');
    });
    expect(el.textContent).toContain('Suspended');
    expect(button('Make a key')).toBeUndefined();
    expect(el.textContent).toContain('Keys cannot be made while the account is suspended.');
    expect(button('Revoke')).toBeDefined(); // taking a key out of use is still possible
  });

  it('revokes a key only after the customer agrees', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(of(overview()));
    api.revokeKey.mockReturnValue(of(undefined));
    const { fixture, button } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Revoke')).toBeDefined();
    });

    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    button('Revoke')!.click();
    await Promise.resolve();
    expect(api.revokeKey).not.toHaveBeenCalled();

    vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
    button('Revoke')!.click();
    await vi.waitFor(() => expect(api.revokeKey).toHaveBeenCalledExactlyOnceWith('tok-1', 'k1'));
  });

  it('signs out: the session is forgotten here and ended on the server', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(of(overview()));
    api.signOut.mockReturnValue(of(undefined));
    const { fixture, el, button } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Sign out')).toBeDefined();
    });

    button('Sign out')!.click();
    await vi.waitFor(() => expect(api.signOut).toHaveBeenCalledExactlyOnceWith('tok-1'));
    fixture.detectChanges();

    expect(sessionStorage.getItem('ar-api-portal-session')).toBeNull();
    expect(el.textContent).toContain('Contact email');
  });

  it('lists the invoices and downloads one with the session', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(
      of(
        overview({
          invoices: [
            {
              id: 'inv1',
              number: 'MNI/26-27/0007',
              state: 'issued',
              periodStartUtc: '2026-11-01T00:00:00Z',
              periodEndUtc: '2026-11-30T00:00:00Z',
              issuedAtUtc: '2026-12-01T00:00:00Z',
              dueAtUtc: '2026-12-08T00:00:00Z',
              totalInPaise: 118000,
              currencyCode: 'INR',
            },
          ],
        }),
      ),
    );
    api.downloadInvoice.mockReturnValue(of(new Blob(['%PDF'], { type: 'application/pdf' })));
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const { fixture, el, button } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Download')).toBeDefined();
    });
    expect(el.textContent).toContain('MNI/26-27/0007');
    expect(el.textContent).toContain('Payment due');

    button('Download')!.click();
    await vi.waitFor(() =>
      expect(api.downloadInvoice).toHaveBeenCalledExactlyOnceWith('tok-1', 'inv1'),
    );
  });

  it('says so when no invoice has been issued', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(of(overview()));
    const { fixture, el } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('No invoice has been issued yet.');
    });
  });

  it('adds a webhook over https and shows its signing secret once', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(of(overview()));
    api.createWebhook.mockReturnValue(
      of({
        id: 'w1',
        url: 'https://hooks.example.com/wa',
        isEnabled: true,
        events: [],
        signingSecret: 'sig-secret-1',
      }),
    );
    const { fixture, el, button, type } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Add webhook')).toBeDefined();
    });
    expect(button('Add webhook')!.disabled).toBe(true);

    type('input[type="url"]', 'http://insecure.example.com');
    expect(button('Add webhook')!.disabled).toBe(true);
    type('input[type="url"]', 'https://hooks.example.com/wa');
    expect(button('Add webhook')!.disabled).toBe(false);

    button('Add webhook')!.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('sig-secret-1');
    });
    expect(api.createWebhook).toHaveBeenCalledExactlyOnceWith('tok-1', {
      url: 'https://hooks.example.com/wa',
      events: ['InboundMessage', 'MessageStatusChanged'],
    });
    button('I have copied it')!.click();
    fixture.detectChanges();
    expect(el.textContent).not.toContain('sig-secret-1');
  });

  it('switches a webhook off, and deletes one only after the customer agrees', async () => {
    sessionStorage.setItem('ar-api-portal-session', 'tok-1');
    api.getOverview.mockReturnValue(
      of(
        overview({
          webhooks: [
            {
              id: 'w1',
              url: 'https://hooks.example.com/wa',
              isEnabled: true,
              events: ['InboundMessage'],
            },
          ],
        }),
      ),
    );
    api.setWebhookEnabled.mockReturnValue(of(undefined));
    api.deleteWebhook.mockReturnValue(of(undefined));
    const { fixture, button } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Turn off')).toBeDefined();
    });

    button('Turn off')!.click();
    await vi.waitFor(() =>
      expect(api.setWebhookEnabled).toHaveBeenCalledExactlyOnceWith('tok-1', 'w1', false),
    );

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(button('Delete')!.disabled).toBe(false);
    });
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    button('Delete')!.click();
    await Promise.resolve();
    expect(api.deleteWebhook).not.toHaveBeenCalled();

    vi.spyOn(window, 'confirm').mockReturnValueOnce(true);
    button('Delete')!.click();
    await vi.waitFor(() =>
      expect(api.deleteWebhook).toHaveBeenCalledExactlyOnceWith('tok-1', 'w1'),
    );
  });

  describe('wallet top-up', () => {
    afterEach(() => delete (window as unknown as { Razorpay?: unknown }).Razorpay);

    const start = {
      checkoutId: 'co-1',
      gateway: 'Razorpay',
      amountInPaise: 250000,
      currency: 'INR',
      razorpay: { keyId: 'rzp_key', orderId: 'order_1', name: 'MNI Assist', description: 'Top up' },
    };

    /** A stand-in for Razorpay Checkout: "pays" as soon as it is opened, or fails, or is closed. */
    function fakeRazorpay(behaviour: 'pay' | 'fail' | 'close') {
      (window as unknown as { Razorpay?: unknown }).Razorpay = class {
        private failed: (() => void) | null = null;
        constructor(
          private readonly options: {
            handler: (r: object) => void;
            modal: { ondismiss: () => void };
          },
        ) {}
        on(_event: string, cb: () => void) {
          this.failed = cb;
        }
        open() {
          if (behaviour === 'pay')
            this.options.handler({
              razorpay_payment_id: 'pay_1',
              razorpay_order_id: 'order_1',
              razorpay_signature: 'sig_1',
            });
          else if (behaviour === 'fail') this.failed?.();
          else this.options.modal.ondismiss();
        }
      };
    }

    async function open() {
      sessionStorage.setItem('ar-api-portal-session', 'tok-1');
      api.getOverview.mockReturnValue(of(overview()));
      const made = create();
      await vi.waitFor(() => {
        made.fixture.detectChanges();
        expect(made.button('Add money')).toBeDefined();
      });
      return made;
    }

    it('only accepts a whole number of rupees between 100 and 10,00,000', async () => {
      const { fixture, button, type } = await open();
      for (const [value, ok] of [
        ['99', false],
        ['100', true],
        ['1000000', true],
        ['1000001', false],
        ['150.5', false],
        ['', false],
      ] as const) {
        type('input[type="number"]', value);
        fixture.detectChanges();
        expect(button('Add money')!.disabled, `₹${value}`).toBe(!ok);
      }
    });

    it('starts the top-up in paise, completes it with the payment signature, and reloads the wallet', async () => {
      fakeRazorpay('pay');
      api.startTopUp.mockReturnValue(of(start));
      api.completeTopUp.mockReturnValue(of({ id: 'co-1', status: 1 }));
      const { fixture, button, type } = await open();
      type('input[type="number"]', '2500');

      button('Add money')!.click();

      await vi.waitFor(() => expect(api.completeTopUp).toHaveBeenCalled());
      expect(api.startTopUp).toHaveBeenCalledExactlyOnceWith('tok-1', 250000);
      expect(api.completeTopUp).toHaveBeenCalledExactlyOnceWith('tok-1', {
        checkoutId: 'co-1',
        razorpayPaymentId: 'pay_1',
        razorpayOrderId: 'order_1',
        razorpaySignature: 'sig_1',
      });
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(toasts.success).toHaveBeenCalled();
      });
      expect(api.getOverview.mock.calls.length).toBeGreaterThan(1); // the balance was read again
    });

    it('says so when the payment fails, and does not credit anything', async () => {
      fakeRazorpay('fail');
      api.startTopUp.mockReturnValue(of(start));
      const { button } = await open();

      button('Add money')!.click();

      await vi.waitFor(() => expect(toasts.warning).toHaveBeenCalled());
      expect(api.completeTopUp).not.toHaveBeenCalled();
      expect(toasts.success).not.toHaveBeenCalled();
    });

    it('stays quiet when the customer closes the payment window', async () => {
      fakeRazorpay('close');
      api.startTopUp.mockReturnValue(of(start));
      const { button } = await open();

      button('Add money')!.click();

      await vi.waitFor(() => expect(api.startTopUp).toHaveBeenCalled());
      await vi.waitFor(() => expect(button('Add money')!.disabled).toBe(false));
      expect(toasts.warning).not.toHaveBeenCalled();
      expect(toasts.success).not.toHaveBeenCalled();
    });
  });
});
