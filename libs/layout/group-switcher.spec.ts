import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { PermissionService } from '@abp/ng.core';
import { describe, expect, it, beforeEach } from 'vitest';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { PlanService } from '@autoreach/core/services/plan.service';
import { CurrentUserService } from '@autoreach/core/services/current-user.service';
import { OnboardingStore } from '@autoreach/core/services/onboarding.store';
import { ArGroupSwitcher } from './group-switcher';
import { NavDrawer } from './nav-drawer';
import { PageContextService } from './page-context.service';

describe('ArGroupSwitcher (beside the header search)', () => {
  let fixture: ComponentFixture<ArGroupSwitcher>;
  let router: Router;
  const collapsed = signal(false);
  const title = signal('Contacts');

  beforeEach(async () => {
    collapsed.set(false);
    title.set('Contacts');
    await TestBed.configureTestingModule({
      imports: [ArGroupSwitcher],
      providers: [
        provideRouter([{ path: '**', component: class Dummy {} }]),
        {
          provide: LanguageService,
          useValue: { t: (k: string, ...a: unknown[]) => k.replace('{0}', String(a[0] ?? '')) },
        },
        { provide: NavDrawer, useValue: { collapsed } },
        { provide: PageContextService, useValue: { title } },
        { provide: PermissionService, useValue: { getGrantedPolicy: () => true } },
        {
          provide: PlanService,
          useValue: {
            edition: () => 0,
            hasPlan: () => true,
            hasFeature: () => true,
            isSwitchedOff: () => false,
          },
        },
        {
          provide: CurrentUserService,
          useValue: { isHostAdmin: () => false, isHost: () => false },
        },
        { provide: OnboardingStore, useValue: { isComplete: () => false } },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ArGroupSwitcher);
  });

  const el = () => fixture.nativeElement as HTMLElement;

  it('shows the section as a button when the sidebar is collapsed', async () => {
    collapsed.set(true);
    await router.navigateByUrl('/contacts');
    fixture.detectChanges();
    expect(el().querySelector('.gs__btn')?.textContent).toContain('Customers');
  });

  it('stays out of the way while the sidebar lists the pages', async () => {
    await router.navigateByUrl('/contacts');
    fixture.detectChanges();
    expect(el().querySelector('.gs__btn')).toBeNull();
  });

  it('opens a list of the section pages with the current one marked, and closes on an outside click', async () => {
    collapsed.set(true);
    await router.navigateByUrl('/contacts');
    fixture.detectChanges();
    expect(el().querySelector('.gs__menu')).toBeNull();

    el().querySelector<HTMLButtonElement>('.gs__btn')?.click();
    fixture.detectChanges();
    const menu = el().querySelector('.gs__menu');
    expect(menu).not.toBeNull();
    expect(menu?.querySelector('.gs__title')?.textContent?.trim()).toBe('Customers');
    const labels = Array.from(menu?.querySelectorAll('.gs__label') ?? []).map((l) =>
      l.textContent?.trim(),
    );
    expect(labels).toEqual(expect.arrayContaining(['Contacts', 'Customer overview', 'Accounts']));
    const active = menu?.querySelector('.gs__item--active');
    expect(active?.textContent).toContain('Contacts');
    expect(active?.querySelector('.gs__current')).not.toBeNull();

    document.dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(el().querySelector('.gs__menu')).toBeNull();
  });
});
