import { Component, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterLink, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';

import { ApiCustomerNumberSource, ApiCustomerOnboardingService } from '@autoreach/api/registration';
import { ArApiCustomerOnboarding } from './api-customer-onboarding';

@Component({ selector: 'ar-auth-shell', template: '<ng-content />' })
class ShellStub {}

@Component({ selector: 'ar-captcha', template: '' })
class CaptchaStub {
  readonly required = output<boolean>();
  readonly token = output<string | null>();
  reset(): void {}
}

function setUp(): { root: HTMLElement; pick: (source: ApiCustomerNumberSource) => void } {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: ApiCustomerOnboardingService, useValue: {} }],
  });
  TestBed.overrideComponent(ArApiCustomerOnboarding, {
    set: { imports: [ShellStub, CaptchaStub, RouterLink] },
  });
  const fixture = TestBed.createComponent(ArApiCustomerOnboarding);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return {
    root,
    pick: (source) => {
      const select = root.querySelector('select') as HTMLSelectElement;
      select.value = String(source);
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    },
  };
}

describe('API customer onboarding — moving a number yourself', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('offers the guided migration to people moving from another provider', () => {
    const { root, pick } = setUp();
    pick(ApiCustomerNumberSource.OtherProvider);

    const link = root.querySelector('.api-onboard__note a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('/channels/migrate');
    expect(root.querySelector('.api-onboard__note')!.textContent).toContain(
      'your current provider',
    );
  });

  it('offers it to people moving from the WhatsApp Business app, in that app’s terms', () => {
    const { root, pick } = setUp();
    pick(ApiCustomerNumberSource.WhatsAppBusinessApp);

    expect(root.querySelector('.api-onboard__note a')).not.toBeNull();
    expect(root.querySelector('.api-onboard__note')!.textContent).toContain(
      'the WhatsApp Business app',
    );
  });

  it('does not show it for a new number or one already on the Cloud API', () => {
    const { root, pick } = setUp();
    expect(root.querySelector('.api-onboard__note')).toBeNull();

    pick(ApiCustomerNumberSource.ExistingCloudApi);
    expect(root.querySelector('.api-onboard__note')).toBeNull();
  });
});
