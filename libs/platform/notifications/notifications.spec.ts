import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { OpsService } from '@autoreach/core/services/ops.service';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { ArNotifications } from './notifications';

describe('ArNotifications loading state', () => {
  let fixture: ComponentFixture<ArNotifications>;
  const loading = signal(true);
  const failed = signal<unknown>(null);
  const items = signal<unknown[]>([]);
  const reload = vi.fn();

  beforeEach(async () => {
    loading.set(true);
    failed.set(null);
    items.set([]);
    reload.mockClear();
    await TestBed.configureTestingModule({
      imports: [ArNotifications],
      providers: [
        provideRouter([]),
        { provide: LanguageService, useValue: { t: (k: string) => k } },
        {
          provide: TemplateService,
          useValue: { getList: () => ({ subscribe: () => undefined, pipe: () => ({}) }) },
        },
        {
          provide: OpsService,
          useValue: {
            notifications: items,
            unreadCount: () => 0,
            unreadCriticalCount: () => 0,
            markRead: vi.fn(),
            markAllRead: vi.fn(),
            notificationsResource: {
              isLoading: loading,
              error: failed,
              hasValue: () => true,
              reload,
            },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ArNotifications);
  });

  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('says it is loading, not "No notifications yet", until the list answers', () => {
    fixture.detectChanges();
    expect(text()).toContain('Loading notifications');
    expect(text()).not.toContain('No notifications yet');
  });

  it('says there are none once the list has loaded empty', () => {
    loading.set(false);
    fixture.detectChanges();
    expect(text()).toContain('No notifications yet.');
  });

  it('offers a retry when the list fails to load', () => {
    loading.set(false);
    failed.set(new Error('boom'));
    fixture.detectChanges();
    expect(text()).toContain('Try again');
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.st__retry')?.click();
    expect(reload).toHaveBeenCalled();
  });
});
