import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { InboxService } from '@autoreach/core/services/inbox.service';
import { OpsService } from '@autoreach/core/services/ops.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { BrandingStore } from '@autoreach/core/services/branding.store';
import { ArHeader } from './header';
import { NavDrawer } from './nav-drawer';
import { PageContextService } from './page-context.service';

describe('ArHeader', () => {
  let fixture: ComponentFixture<ArHeader>;
  let logout: ReturnType<typeof vi.fn>;
  const helpOpen = signal(false);
  const toggleHelp = vi.fn();

  beforeEach(async () => {
    logout = vi.fn();
    helpOpen.set(false);
    toggleHelp.mockClear();
    await TestBed.configureTestingModule({
      imports: [ArHeader],
      providers: [
        provideRouter([{ path: '**', component: class Dummy {} }]),
        {
          provide: LanguageService,
          useValue: {
            t: (k: string, ...args: (string | number)[]) =>
              k.replace(/\{(\d+)\}/g, (m, i) => String(args[+i] ?? m)),
          },
        },
        {
          provide: NavDrawer,
          useValue: { open: signal(false), toggle: vi.fn(), collapsed: signal(false) },
        },
        {
          provide: PageContextService,
          useValue: { title: signal('Contacts'), helpOpen, toggleHelp },
        },
        { provide: PermissionService, useValue: { getGrantedPolicy: () => true } },
        {
          provide: PlanService,
          useValue: {
            edition: () => 0,
            hasPlan: () => true,
            hasFeature: () => true,
            isSwitchedOff: () => false,
            plan: () => 0,
            features: () => [],
          },
        },
        {
          provide: CurrentUserService,
          useValue: {
            isHostAdmin: () => false,
            isHost: () => false,
            permissionState: () => 0,
            tenantName: () => 'Acme',
            logout,
          },
        },
        { provide: InboxService, useValue: { unassignedCount: () => 5 } },
        { provide: OpsService, useValue: { unreadCount: () => 3 } },
        { provide: OnboardingStore, useValue: { isComplete: () => false } },
        { provide: BrandingStore, useValue: { logoDataUrl: signal(null) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ArHeader);
    fixture.detectChanges();
  });

  const el = () => fixture.nativeElement as HTMLElement;

  it('lists inbox, notifications and help, with sign out last so it is the right-most', () => {
    const labels = Array.from(el().querySelectorAll('.hd__tool')).map((t) =>
      t.getAttribute('aria-label'),
    );
    expect(labels).toEqual([
      'Inbox, 5 new',
      'Notifications, 3 new',
      expect.stringContaining('Help'),
    ]);
    const last = el().querySelector('.hd__tools')?.lastElementChild;
    expect(last?.classList.contains('hd__signout')).toBe(true);
    expect(last?.textContent).toContain('Sign out');
  });

  it('shows the workspace name beside the search', () => {
    expect(el().querySelector('.hd__ws-name')?.textContent?.trim()).toBe('Acme');
    expect(el().querySelector('.hd__search')).not.toBeNull();
  });

  it('signs out and toggles help from its buttons', () => {
    el().querySelector<HTMLButtonElement>('.hd__signout')?.click();
    expect(logout).toHaveBeenCalled();
    el().querySelector<HTMLButtonElement>('button.hd__tool')?.click();
    expect(toggleHelp).toHaveBeenCalled();
  });
});
