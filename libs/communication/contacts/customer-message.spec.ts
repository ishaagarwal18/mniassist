import { PlanService } from '@autoreach/core/services/plan.service';
import { PermissionService } from '@abp/ng.core';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { CockpitOriginService } from '@autoreach/layout/cockpit-origin.service';
import { ContactService } from '@autoreach/api/contacts/contact.service';
import { CustomerAccountService } from '@autoreach/api/contacts/customer-account.service';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { CustomerCommunicationService } from '@autoreach/api/sales/customer-communication.service';
import { DeliveryChallanService } from '@autoreach/api/sales/delivery-challan.service';
import { SalesInvoiceService } from '@autoreach/api/sales/sales-invoice.service';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import { SmsChannelService } from '@autoreach/api/sms/sms-channel.service';
import { ArCustomerMessage } from './customer-message';

describe('ArCustomerMessage template choices', () => {
  it('offers approved WhatsApp templates and leaves out authentication ones', async () => {
    const unused = { useValue: {} };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy: () => false, getGrantedPolicy$: () => of(false) },
        },
        { provide: PlanService, useValue: { channelOn: () => true, isSwitchedOff: () => false } },
        { provide: ToastService, useValue: { error: () => {}, success: () => {} } },
        { provide: Router, useValue: { navigateByUrl: () => Promise.resolve(true) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: { get: () => null }, queryParamMap: { get: () => null } },
          },
        },
        { provide: CockpitOriginService, useValue: {} },
        { provide: ChannelService, useValue: { channels: signal([]) } },
        { provide: ContactService, ...unused },
        { provide: CustomerAccountService, ...unused },
        { provide: CustomerCommunicationService, ...unused },
        { provide: SalesOrderService, ...unused },
        { provide: DeliveryChallanService, ...unused },
        { provide: SalesInvoiceService, ...unused },
        { provide: SmsChannelService, ...unused },
        {
          provide: TemplateService,
          useValue: {
            getList: () =>
              of({
                items: [
                  { id: 't1', name: 'order_update', category: 2, components: [] },
                  { id: 't2', name: 'login_code', category: 3, components: [] },
                ],
                totalCount: 2,
              }),
          },
        },
      ],
    });
    TestBed.overrideComponent(ArCustomerMessage, {
      set: { template: '', templateUrl: undefined, styleUrl: undefined, imports: [] },
    });
    const fixture = TestBed.createComponent(ArCustomerMessage);
    const page = fixture.componentInstance as unknown as {
      chooseChannel(id: string): void;
      templates(): { id: string; name: string }[];
    };
    page.chooseChannel('ch-1');
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(page.templates().map((t) => t.name)).toEqual(['order_update']);
  });
});
