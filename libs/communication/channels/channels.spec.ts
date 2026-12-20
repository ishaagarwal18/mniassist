import { PlanService } from '@autoreach/core/services/plan.service';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PermissionService } from '@abp/ng.core';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChannelService as ChannelStore } from '@autoreach/core/services/channel.service';
import type { Channel } from '@autoreach/core/models/channel.model';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArMeter } from '@autoreach/ui';
import { ChannelService as ChannelApi } from '@autoreach/api/channels';
import { ArChannels } from './channels';
import { ArConnectNumberDialog } from './connect-number-dialog';
import { ArSmsInboundCard } from './sms-inbound-card';
import { ArSlot } from '@autoreach/ui/slot';

vi.mock('@syncfusion/ej2-angular-popups', () => ({ DialogComponent: class {} }));
vi.mock('@syncfusion/ej2-angular-navigations', () => ({
  TabAllModule: class {},
  TabComponent: class {},
  TabItemsDirective: class {},
  TabItemDirective: class {},
}));

@Component({ selector: 'ar-topbar', template: '<ng-content />' })
class TestTopbar {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly help = input<string>();
}
@Component({ selector: 'ar-meter', template: '' })
class TestMeter {
  readonly value = input<number>();
  readonly tone = input<string>();
  readonly label = input<string>();
}
@Component({ selector: 'ar-sms-inbound-card', template: '' })
class TestSms {}
@Component({ selector: 'ar-connect-number-dialog', template: '' })
class TestConnect {}
@Component({ selector: 'ar-slot', template: '' })
class TestSlot {
  readonly slot = input<unknown>();
  readonly panel = input<string>();
  readonly inputs = input<unknown>();
  readonly outputs = input<unknown>();
}

const base: Channel = {
  id: 'c1',
  wabaId: 'w',
  phoneNumberId: 'p',
  displayPhone: '+91 98765 43210',
  displayName: 'Vertex',
  nameStatus: 'approved',
  quality: 'green',
  tier: 'tier1',
  used24h: 0,
  throughput: 80,
  restricted: false,
};

describe('Channels: a number kept on the WhatsApp Business app', () => {
  const reload = vi.fn();
  const retry = vi.fn();
  const toasts = { success: vi.fn(), warning: vi.fn() };
  const channels = signal<Channel[]>([]);

  function create(list: Channel[]) {
    channels.set(list);
    const fixture = TestBed.createComponent(ArChannels);
    fixture.detectChanges();
    const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
    const button = (label: string) =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement | undefined;
    return { fixture, text, button };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [ArChannels],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: {}, paramMap: { get: () => null } } },
        },
        {
          provide: ChannelStore,
          useValue: { channels, loading: signal(false), error: signal(null), reload },
        },
        { provide: ChannelApi, useValue: { retryCoexistenceSync: retry } },
        { provide: PlanService, useValue: { isSwitchedOff: () => false, channelOn: () => true } },
        { provide: ToastService, useValue: toasts },
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy$: () => of(false), getGrantedPolicy: () => false },
        },
      ],
    }).overrideComponent(ArChannels, {
      remove: {
        imports: [ArTopbar, ArMeter, ArSmsInboundCard, ArConnectNumberDialog, ArSlot],
      },
      add: { imports: [TestTopbar, TestMeter, TestSms, TestConnect, TestSlot] },
    });
  });

  it('shows nothing extra for an ordinary number', () => {
    const { text, button } = create([base]);
    expect(text()).not.toContain('WhatsApp Business app');
    expect(button('Retry sync')).toBeUndefined();
  });

  it('shows that the number is on the app and that its sync is running', () => {
    const { text, button } = create([
      { ...base, throughput: 20, coexistence: { sync: 'syncing', message: null } },
    ]);
    expect(text()).toContain('WhatsApp Business app');
    expect(text()).toContain('Keep the WhatsApp Business app open');
    expect(button('Retry sync')).toBeUndefined(); // already running
  });

  it('shows why a sync failed and offers a retry', () => {
    const { text, button } = create([
      { ...base, coexistence: { sync: 'failed', message: 'Meta did not accept the request.' } },
    ]);
    expect(text()).toContain('The contact and chat sync did not finish.');
    expect(text()).toContain('Meta did not accept the request.');
    expect(button('Retry sync')).toBeDefined();
  });

  it('does not offer a retry for a finished sync', () => {
    const { text, button } = create([
      { ...base, coexistence: { sync: 'complete', message: 'Synced 5 contacts and 10 messages.' } },
    ]);
    expect(text()).toContain('Synced 5 contacts and 10 messages.');
    expect(button('Retry sync')).toBeUndefined();
  });

  it('asks the server again and refreshes the list', async () => {
    retry.mockReturnValue(of({}));
    const { fixture, button } = create([
      { ...base, coexistence: { sync: 'failed', message: null } },
    ]);
    button('Retry sync')!.click();
    await fixture.whenStable();
    expect(retry).toHaveBeenCalledExactlyOnceWith('c1');
    expect(reload).toHaveBeenCalled();
    expect(toasts.success).toHaveBeenCalled();
  });

  it('reports the server’s reason when Meta’s window has closed', async () => {
    retry.mockReturnValue(
      throwError(() => ({
        error: { error: { message: 'Meta only takes the sync request for 24 hours.' } },
      })),
    );
    const { fixture, button } = create([
      { ...base, coexistence: { sync: 'failed', message: null } },
    ]);
    button('Retry sync')!.click();
    await fixture.whenStable();
    expect(toasts.warning).toHaveBeenCalledWith(
      'Meta only takes the sync request for 24 hours.',
      'Retry sync',
    );
    expect(reload).not.toHaveBeenCalled();
  });
});
