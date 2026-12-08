import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ChannelService as ChannelApi } from '@autoreach/api/channels';
import { ChannelService as ChannelStore } from '@autoreach/core/services/channel.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArDialog } from '@autoreach/ui/dialog';
import { ArTabs } from '@autoreach/ui/tabs';
import { ArConnectNumberDialog } from './connect-number-dialog';
import { FacebookSignupService } from './facebook-signup.service';
import { FacebookSdkError } from './facebook-sdk';

// Dialogs and tabs are replaced through TestBed below. Keep their third-party
// widgets out of Node, where Syncfusion's mixed CJS/ESM exports cannot be loaded.
vi.mock('@syncfusion/ej2-angular-popups', () => ({ DialogComponent: class {} }));
vi.mock('@syncfusion/ej2-angular-navigations', () => ({
  TabAllModule: class {},
  TabComponent: class {},
  TabItemsDirective: class {},
  TabItemDirective: class {},
}));

const facebook = {
  prepare: vi.fn<(appId: string, graphVersion: string) => Promise<void>>(),
  launch:
    vi.fn<
      (
        configuration: string,
        options?: { coexistence?: boolean },
      ) => Promise<{ code: string | null; status: string | null }>
    >(),
};

@Component({ selector: 'ar-dialog', template: '<ng-content />' })
class TestDialog {
  readonly title = input<string>();
  readonly dismiss = output<void>();
}

@Component({
  selector: 'ar-tabs',
  template: `@for (tab of tabs(); track tab) {
    <button (click)="activeChange.emit(tab)">{{ tab }}</button>
  }`,
})
class TestTabs {
  readonly tabs = input<readonly string[]>([]);
  readonly active = input<string>();
  readonly activeChange = output<string>();
}

const session = {
  id: 'session',
  metaAppId: 'app',
  embeddedSignupConfigurationId: 'configuration',
  graphVersion: 'v25.0',
};

describe('guided WhatsApp connection', () => {
  const api = {
    connectExisting: vi.fn(() => of({ displayPhoneNumber: '+91 79845 77527' })),
    getOrStartOnboarding: vi.fn(() => of(session)),
    completeEmbeddedSignup: vi.fn(() => of({ ...session, completedAtUtc: '2026-10-15' })),
    completeCoexistenceSignup: vi.fn(() => of({ ...session, completedAtUtc: '2026-10-15' })),
  };
  const channels = { reload: vi.fn() };
  const toasts = { success: vi.fn(), warning: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    facebook.prepare.mockResolvedValue(undefined);
    facebook.launch.mockResolvedValue({ code: null, status: 'unknown' });
    TestBed.configureTestingModule({
      imports: [ArConnectNumberDialog],
      providers: [
        provideRouter([]),
        { provide: ChannelApi, useValue: api },
        { provide: ChannelStore, useValue: channels },
        { provide: ToastService, useValue: toasts },
        { provide: FacebookSignupService, useValue: facebook },
      ],
    }).overrideComponent(ArConnectNumberDialog, {
      remove: { imports: [ArDialog, ArTabs] },
      add: { imports: [TestDialog, TestTabs] },
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  function create() {
    const fixture = TestBed.createComponent(ArConnectNumberDialog);
    fixture.detectChanges();
    const button = (text: string) =>
      Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
      ).find((b) => b.textContent?.trim() === text);
    const waitForFacebook = () =>
      vi.waitFor(() => {
        fixture.detectChanges();
        expect(button('Continue with Facebook')).toBeDefined();
      });
    return { fixture, button, waitForFacebook };
  }

  function finishFacebook() {
    facebook.launch.mockImplementation(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://www.facebook.com',
          data: JSON.stringify({
            type: 'WA_EMBEDDED_SIGNUP',
            event: 'FINISH',
            data: { waba_id: 'waba', phone_number_id: 'number', business_id: 'business' },
          }),
        }),
      );
      return Promise.resolve({ code: 'one-time-code', status: 'connected' });
    });
  }

  function finishFacebookWith(event: string, data: Record<string, string>) {
    facebook.launch.mockImplementation(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://www.facebook.com',
          data: JSON.stringify({ type: 'WA_EMBEDDED_SIGNUP', event, data }),
        }),
      );
      return Promise.resolve({ code: 'one-time-code', status: 'connected' });
    });
  }

  describe('keeping the WhatsApp Business app (coexistence)', () => {
    it('explains that the number stays on the app and is not the move flow', async () => {
      const { fixture, button, waitForFacebook } = create();
      button('Keep my WhatsApp Business app')!.click();
      await waitForFacebook();
      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('The number is not moved');
      expect(text).toContain('Installing WhatsApp Business does not need a Facebook account');
      expect(text).toContain('regular WhatsApp Messenger app cannot share a number');
      expect(text).toContain('20 per second');
      expect(text).toContain('Open guided number migration');
      expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).toBeNull();
    });

    it('asks Meta for app onboarding, then connects without a PIN', async () => {
      finishFacebookWith('FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', {
        waba_id: 'waba',
        business_id: 'business',
      });
      const { fixture, button, waitForFacebook } = create();
      button('Keep my WhatsApp Business app')!.click();
      await waitForFacebook();
      button('Continue with Facebook')!.click();
      expect(facebook.launch).toHaveBeenCalledWith('configuration', { coexistence: true });
      await vi.waitFor(() => expect(api.completeCoexistenceSignup).toHaveBeenCalled());
      expect(api.completeCoexistenceSignup).toHaveBeenCalledExactlyOnceWith('session', {
        authorizationCode: 'one-time-code',
        wabaId: 'waba',
        phoneNumberId: null,
        businessPortfolioId: 'business',
      });
      expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
      await fixture.whenStable();
      expect(channels.reload).toHaveBeenCalledOnce();
      expect(toasts.success).toHaveBeenCalledWith(
        expect.stringContaining('Keep the WhatsApp Business app open'),
        'Connect a number',
      );
    });

    it('uses the coexistence configuration when the platform has one', async () => {
      api.getOrStartOnboarding.mockReturnValueOnce(
        of({ ...session, coexistenceConfigurationId: 'app-onboarding-config' }),
      );
      const { button, waitForFacebook } = create();
      button('Keep my WhatsApp Business app')!.click();
      await waitForFacebook();
      button('Continue with Facebook')!.click();
      expect(facebook.launch).toHaveBeenCalledWith('app-onboarding-config', { coexistence: true });
    });

    it('does not connect when Meta finished a plain signup instead', async () => {
      finishFacebook(); // a plain FINISH with a number: not an app onboarding
      const { fixture, button, waitForFacebook } = create();
      button('Keep my WhatsApp Business app')!.click();
      await waitForFacebook();
      button('Continue with Facebook')!.click();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain(
          'Meta did not connect your WhatsApp Business app number',
        );
      });
      expect(api.completeCoexistenceSignup).not.toHaveBeenCalled();
      expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
    });

    it('never finishes a standard signup from an app-onboarding event', async () => {
      finishFacebookWith('FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING', {
        waba_id: 'waba',
        business_id: 'business',
      });
      const { fixture, button, waitForFacebook } = create();
      await waitForFacebook();
      button('Continue with Facebook')!.click(); // the standard tab
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain(
          'Facebook did not return your number details',
        );
      });
      expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).toBeNull();
      expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
      expect(api.completeCoexistenceSignup).not.toHaveBeenCalled();
    });

    it('drops a half-finished standard signup when the customer switches route', async () => {
      finishFacebook();
      const { fixture, button, waitForFacebook } = create();
      await waitForFacebook();
      button('Continue with Facebook')!.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).not.toBeNull();
      button('Keep my WhatsApp Business app')!.click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).toBeNull();
      expect(button('Connect number')).toBeUndefined();
    });
  });

  it('connects an existing account without Facebook or a PIN and clears the token', async () => {
    const { fixture, button } = create();
    button('Existing Cloud API account')!.click();
    fixture.detectChanges();
    const set = (name: string, value: string) => {
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
        `input[name="${name}"]`,
      )!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    set('existingWabaId', '1796302948057925');
    set('existingPhoneId', '1301246016412080');
    set('existingAccessToken', 'private-token');
    fixture.detectChanges();
    expect(button('Connect existing number')!.disabled).toBe(false);
    button('Connect existing number')!.click();
    await vi.waitFor(() => expect(channels.reload).toHaveBeenCalled());
    fixture.detectChanges();
    expect(facebook.launch).not.toHaveBeenCalled();
    expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
        'input[name="existingAccessToken"]',
      )!.value,
    ).toBe('');
  });

  it('automatically prepares Facebook and only offers sign-in when it is ready', async () => {
    let ready!: () => void;
    facebook.prepare.mockReturnValue(new Promise((resolve) => (ready = resolve)));
    const { fixture, button } = create();
    await fixture.whenStable();
    expect(api.getOrStartOnboarding).toHaveBeenCalledOnce();
    expect(button('Continue with Facebook')).toBeUndefined();
    expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).toBeNull();
    ready();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(button('Continue with Facebook')?.disabled).toBe(false);
    expect(button('Start setup')).toBeUndefined();
  });

  it('opens Facebook in the click handler, then requests a PIN and completes exactly once', async () => {
    finishFacebook();
    const { fixture, button, waitForFacebook } = create();
    await waitForFacebook();
    button('Continue with Facebook')!.click();
    expect(facebook.launch).toHaveBeenCalledWith('configuration', { coexistence: false });
    expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
    await fixture.whenStable();
    fixture.detectChanges();
    const pin = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      'input[name=twoStepPin]',
    )!;
    expect(pin).not.toBeNull();
    expect(button('Connect number')?.disabled).toBe(true);
    pin.value = '12345';
    pin.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(button('Connect number')?.disabled).toBe(true);
    pin.value = '123456';
    pin.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    button('Connect number')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.completeEmbeddedSignup).toHaveBeenCalledExactlyOnceWith('session', {
      authorizationCode: 'one-time-code',
      wabaId: 'waba',
      phoneNumberId: 'number',
      businessPortfolioId: 'business',
      twoStepPin: '123456',
    });
    expect(channels.reload).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain('Your WhatsApp number is connected.');
    expect(fixture.nativeElement.querySelector('input[name=twoStepPin]')).toBeNull();
  });

  it('offers a direct retry instead of diagnosing an immediate response as a blocked popup', async () => {
    const { fixture, button, waitForFacebook } = create();
    await waitForFacebook();
    button('Continue with Facebook')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Facebook sign-in did not finish.');
    expect(fixture.nativeElement.textContent).not.toContain('Allow pop-ups');
    expect(button('Try Facebook again')?.disabled).toBe(false);
    button('Try Facebook again')!.click();
    expect(facebook.launch).toHaveBeenCalledTimes(2);
    expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
    await fixture.whenStable();
  });

  it('recovers from SDK loading failure using the in-app Try again action', async () => {
    facebook.prepare.mockRejectedValueOnce(new Error('Network failure'));
    const { fixture, button, waitForFacebook } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Facebook sign-in could not load.');
    });
    expect(button('Continue with Facebook')).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('Facebook sign-in could not load.');
    button('Try again')!.click();
    await waitForFacebook();
    expect(button('Continue with Facebook')?.disabled).toBe(false);
    expect(api.getOrStartOnboarding).toHaveBeenCalledTimes(2);
  });

  it('names a blocked Facebook script instead of blaming the connection', async () => {
    facebook.prepare.mockRejectedValueOnce(new FacebookSdkError('blocked', 'blocked'));
    const { fixture } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('blocked Facebook');
    });
    expect(fixture.nativeElement.textContent).toContain('connect.facebook.net');
  });

  it('reports a server refusal as the setup failing, not Facebook', async () => {
    api.getOrStartOnboarding.mockReturnValueOnce(
      throwError(() => ({ error: { error: { message: 'Your role cannot manage channels.' } } })),
    );
    const { fixture } = create();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'WhatsApp setup could not start: Your role cannot manage channels.',
      );
    });
    expect(fixture.nativeElement.textContent).not.toContain('Facebook sign-in could not load');
    expect(facebook.prepare).not.toHaveBeenCalled();
  });

  it('discards the authorization result if the dialog is closed while Facebook is open', async () => {
    let resolveLogin!: (value: { code: string; status: string }) => void;
    facebook.launch.mockReturnValue(new Promise((resolve) => (resolveLogin = resolve)));
    const { fixture, button, waitForFacebook } = create();
    await waitForFacebook();
    button('Continue with Facebook')!.click();
    fixture.destroy();
    resolveLogin({ code: 'unused-code', status: 'connected' });
    await Promise.resolve();
    expect(api.completeEmbeddedSignup).not.toHaveBeenCalled();
  });
});
