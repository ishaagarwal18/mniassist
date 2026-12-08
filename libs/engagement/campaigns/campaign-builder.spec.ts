import { PermissionService } from '@abp/ng.core';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { ArCampaignBuilder } from './campaign-builder';
import { CampaignStore } from '@autoreach/core/services/campaign.service';

describe('ArCampaignBuilder template choices', () => {
  it('offers approved templates by name and leaves out authentication ones', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy: () => true, getGrantedPolicy$: () => of(true) },
        },
        { provide: ToastService, useValue: { error: () => {}, success: () => {} } },
        { provide: ConfirmService, useValue: {} },
        {
          provide: CampaignStore,
          useValue: { campaigns: signal([]), loading: signal(false), load: () => {} },
        },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } },
        },
        { provide: CockpitOriginService, useValue: {} },
        { provide: ChannelService, useValue: { channels: signal([]) } },
        {
          provide: TemplateService,
          useValue: {
            getList: () =>
              of({
                items: [
                  { id: 't2', name: 'spring_offer', category: 1 },
                  { id: 't3', name: 'login_code', category: 3 },
                  { id: 't1', name: 'abandoned_cart', category: 1 },
                ],
                totalCount: 3,
              }),
          },
        },
      ],
    });
    TestBed.overrideComponent(ArCampaignBuilder, {
      set: { template: '', templateUrl: undefined, styleUrl: undefined, imports: [] },
    });
    const fixture = TestBed.createComponent(ArCampaignBuilder);
    const builder = fixture.componentInstance as unknown as {
      chooseChannel(id: string): void;
      approvedTemplates(): { id: string; name: string }[];
      newTemplate(): string;
    };
    builder.chooseChannel('ch-1');
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(builder.approvedTemplates().map((t) => t.name)).toEqual([
      'abandoned_cart',
      'spring_offer',
    ]);
    expect(builder.newTemplate()).toBe('t1');
  });
});
