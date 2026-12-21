import { PermissionService } from '@abp/ng.core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { WhatsAppCallService } from '@autoreach/api/messaging/whats-app-call.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArWhatsAppCalls } from './whatsapp-calls';

function makePage(): { callerName(c: unknown): string } {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: WhatsAppCallService,
        useValue: {
          getLog: () => of({ items: [], totalCount: 0 }),
          getSettings: () => of({ recordCalls: false, hasAnnouncement: false }),
        },
      },
      {
        provide: PermissionService,
        useValue: { getGrantedPolicy: () => true, getGrantedPolicy$: () => of(true) },
      },
      { provide: ConfirmService, useValue: {} },
      { provide: ToastService, useValue: {} },
    ],
  });
  return TestBed.runInInjectionContext(() => new ArWhatsAppCalls()) as never;
}

describe('WhatsApp calls row names', () => {
  it('uses the name, then the number, and never "+null"', () => {
    const page = makePage();
    expect(page.callerName({ contactName: 'Ravi', contactWaId: '919800000001' })).toBe('Ravi');
    expect(page.callerName({ contactName: null, contactWaId: '919800000001' })).toBe(
      '+919800000001',
    );
    expect(page.callerName({ contactName: null, contactWaId: null })).toBe('Unknown number');
    expect(page.callerName({ contactName: '', contactWaId: undefined })).toBe('Unknown number');
  });
});
