import { PermissionService } from '@abp/ng.core';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ChannelService } from '../../../core/services/channel.service';
import { ToastService } from '../../../core/ui/toast.service';
import { CockpitOriginService } from '../../../layout/cockpit-origin.service';
import { ContactService } from '../../../proxy/contacts/contact.service';
import { CustomerAccountService } from '../../../proxy/contacts/customer-account.service';
import { TemplateService } from '../../../proxy/messaging/template.service';
import { CustomerCommunicationService } from '../../../proxy/sales/customer-communication.service';
import { DeliveryChallanService } from '../../../proxy/sales/delivery-challan.service';
import { SalesInvoiceService } from '../../../proxy/sales/sales-invoice.service';
import { SalesOrderService } from '../../../proxy/sales/sales-order.service';
import { SmsChannelService } from '../../../proxy/sms/sms-channel.service';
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
