import { PermissionService } from '@abp/ng.core';
import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AutomationService,
  CollectionScheduleService,
  PaymentPromiseService,
} from '@autoreach/api/automation';
import { ContactService } from '@autoreach/api/contacts/contact.service';
import { AutomationNodeKind, AutomationTriggerKind } from '@autoreach/api/messaging';
import { AutomationState } from '@autoreach/api/messaging/automation-state.enum';
import { SmsChannelService, SmsTemplateStatus } from '@autoreach/api/sms/sms-channel.service';
import { ArContactPicker } from '@autoreach/communication';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { TemplateService } from '@autoreach/core/services/template.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArDialog } from '@autoreach/ui';
import { ArDunningSchedule } from './dunning-schedule';
import { DUNNING_AUTOMATION_NAME, newRow, rowsToNodes } from './dunning-schedule.logic';

@Component({ selector: 'ar-topbar', template: '<ng-content />' })
class TestTopbar {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly help = input<string>();
}

@Component({
  selector: 'ar-dialog',
  template: '<ng-content /><ng-content select="[dialogActions]" />',
})
class TestDialog {
  readonly title = input<string>();
  readonly width = input<string>();
  readonly dismiss = output<void>();
}

@Component({ selector: 'ar-contact-picker', template: '' })
class TestPicker {
  readonly picked = output<unknown>();
}

const waTemplates = [
  { id: 't1', name: 'payment_due', status: 'approved', variableCount: 3 },
  { id: 't2', name: 'payment_reminder_link', status: 'approved', variableCount: 4 },
];
const catalog = {
  whatsapp: new Map([['t1', { name: 'payment_due', variables: 3, approved: true }]]),
  sms: new Map(),
};

const overdueRow = {
  kind: 'erp' as const,
  invoiceId: 'inv-1',
  number: 'INV-1001',
  customerName: 'Rao Pumps',
  amountDueInPaise: 135000_00,
  dueDate: '2026-12-01T00:00:00',
  daysOverdue: 12,
  promise: null,
};

describe('ArDunningSchedule (Payment reminders screen)', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let promises: Record<string, ReturnType<typeof vi.fn>>;
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let schedules: Record<string, ReturnType<typeof vi.fn>>;
  let confirmed: ReturnType<typeof vi.fn>;
  let channelActive: { id: string } | null;

  beforeEach(() => {
    channelActive = { id: 'ch-1' };
    api = {
      getList: vi.fn().mockReturnValue(of({ items: [], totalCount: 0 })),
      get: vi.fn(),
      create: vi.fn().mockReturnValue(of({ id: 'a-1', state: AutomationState.Draft, nodes: [] })),
      update: vi.fn(),
      activate: vi.fn().mockReturnValue(of({ id: 'a-1', state: AutomationState.Active })),
      pause: vi.fn().mockReturnValue(of({ id: 'a-1', state: AutomationState.Paused })),
    };
    promises = {
      getOverdue: vi.fn().mockReturnValue(of({ items: [overdueRow] })),
      record: vi.fn().mockReturnValue(of({ id: 'p-1' })),
      cancel: vi.fn().mockReturnValue(of(undefined)),
      recordClaim: vi.fn().mockReturnValue(of({ id: 'c-1' })),
      cancelClaim: vi.fn().mockReturnValue(of(undefined)),
      raiseIssue: vi.fn().mockReturnValue(of({ id: 'i-1' })),
      resolveIssue: vi.fn().mockReturnValue(of(undefined)),
    };
    toast = { success: vi.fn(), error: vi.fn() };
    schedules = {
      getAssignments: vi.fn().mockReturnValue(of({ items: [] })),
      assign: vi.fn().mockReturnValue(of({ id: 'as-1' })),
      clear: vi.fn().mockReturnValue(of(undefined)),
    };
    confirmed = vi.fn().mockResolvedValue(true);

    TestBed.configureTestingModule({
      imports: [ArDunningSchedule],
      providers: [
        provideRouter([]),
        { provide: AutomationService, useValue: api },
        { provide: PaymentPromiseService, useValue: promises },
        {
          provide: SmsChannelService,
          useValue: {
            getTemplates: () =>
              of([
                {
                  id: 's1',
                  name: 'pay_sms',
                  status: SmsTemplateStatus.Approved,
                  variableNames: ['a', 'b'],
                },
              ]),
          },
        },
        { provide: ChannelService, useValue: { active: () => channelActive } },
        { provide: TemplateService, useValue: { templates: () => waTemplates } },
        { provide: ToastService, useValue: toast },
        { provide: CollectionScheduleService, useValue: schedules },
        {
          provide: ContactService,
          useValue: { get: () => of({ displayName: 'Rao', companyName: 'Rao Pumps' }) },
        },
        { provide: ConfirmService, useValue: { confirm: confirmed } },
        {
          provide: PermissionService,
          useValue: { getGrantedPolicy: () => true, getGrantedPolicy$: () => of(true) },
        },
      ],
    }).overrideComponent(ArDunningSchedule, {
      remove: { imports: [ArTopbar, ArDialog, ArContactPicker] },
      add: { imports: [TestTopbar, TestDialog, TestPicker] },
    });
  });

  async function create() {
    const fixture = TestBed.createComponent(ArDunningSchedule);
    fixture.detectChanges();
    await fixture.whenStable();
    // The screen loads with promise chains Angular does not track: let them finish.
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    return fixture;
  }

  const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';
  const button = (f: { nativeElement: HTMLElement }, label: string) =>
    [...f.nativeElement.querySelectorAll('button')].find(
      (b) => (b.textContent ?? '').trim() === label,
    ) as HTMLButtonElement | undefined;
  const rowCount = (f: { nativeElement: HTMLElement }) =>
    f.nativeElement.querySelectorAll('.ds-row').length;

  it('opens with nothing saved and offers the suggested schedule', async () => {
    const f = await create();
    expect(text(f)).toContain('Not saved yet');
    expect(rowCount(f)).toBe(0);

    button(f, 'Start from a suggested schedule')!.click();
    f.detectChanges();
    expect(rowCount(f)).toBe(5);
    expect(text(f)).toContain('Task for your team');
  });

  it('refuses to save an incomplete schedule and says what is missing', async () => {
    const f = await create();
    button(f, 'Start from a suggested schedule')!.click();
    f.detectChanges();

    button(f, 'Save schedule')!.click();
    await f.whenStable();
    f.detectChanges();

    expect(api['create']).not.toHaveBeenCalled();
    expect(text(f)).toContain('Fix before saving');
    expect(text(f)).toContain('choose an approved template');
  });

  it('saves a complete schedule as an Invoice overdue automation starting before the due date', async () => {
    const f = await create();
    const c = f.componentInstance as unknown as {
      rows: { set(r: unknown[]): void };
      save(): Promise<void>;
    };
    c.rows.set([{ ...newRow('whatsapp', -3), templateId: 't1' }, newRow('email', 7)]);

    await c.save();

    const input = api['create'].mock.calls[0][0];
    expect(input.trigger).toBe(AutomationTriggerKind.InvoiceOverdue);
    expect(input.name).toBe(DUNNING_AUTOMATION_NAME);
    expect(input.channelId).toBe('ch-1');
    expect(JSON.parse(input.triggerConfigJson)).toEqual({ days: -3 });
    f.detectChanges();
    expect(text(f)).toContain('Saved. Switch it on to start sending reminders.');
  });

  it('shows the days as a number with a before or after choice', async () => {
    const f = await create();
    const c = f.componentInstance as unknown as {
      rows: { (): { key: string; days: number }[]; set(r: unknown[]): void };
      setSide(key: string, side: 'before' | 'after'): void;
      setDays(key: string, n: number): void;
    };
    c.rows.set([newRow('email', 7)]);
    const key = c.rows()[0].key;

    c.setSide(key, 'before');
    expect(c.rows()[0].days).toBe(-7);
    c.setDays(key, 3);
    expect(c.rows()[0].days).toBe(-3);
    c.setSide(key, 'after');
    expect(c.rows()[0].days).toBe(3);
  });

  it('loads the saved schedule, and switches it on and off', async () => {
    const nodes = rowsToNodes(
      [{ ...newRow('whatsapp', 3), templateId: 't1' }, newRow('email', 7)],
      catalog,
    );
    api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
    api['get'].mockReturnValue(
      of({
        id: 'a-1',
        name: DUNNING_AUTOMATION_NAME,
        state: AutomationState.Paused,
        triggerConfigJson: '{"days":3}',
        nodes,
      }),
    );

    const f = await create();
    expect(rowCount(f)).toBe(2);
    expect(text(f)).toContain('Off.');

    button(f, 'Switch on')!.click();
    await f.whenStable();
    f.detectChanges();
    expect(api['activate']).toHaveBeenCalledWith('a-1');
    expect(text(f)).toContain('On.');
    expect(toast.success).toHaveBeenCalledWith(`"${DUNNING_AUTOMATION_NAME}" is on.`);

    button(f, 'Switch off')!.click();
    await f.whenStable();
    expect(api['pause']).toHaveBeenCalledWith('a-1');
  });

  it('leaves an automation edited in the builder alone', async () => {
    const nodes = rowsToNodes([{ ...newRow('whatsapp', 3), templateId: 't1' }], catalog);
    nodes.find((n) => n.configJson?.includes('templateId'))!.kind = AutomationNodeKind.Webhook;
    api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
    api['get'].mockReturnValue(
      of({
        id: 'a-1',
        name: DUNNING_AUTOMATION_NAME,
        state: AutomationState.Draft,
        triggerConfigJson: '{"days":3}',
        nodes,
      }),
    );

    const f = await create();

    expect(text(f)).toContain('This screen won');
    expect(button(f, 'Save schedule')!.disabled).toBe(true);
    expect(rowCount(f)).toBe(0);
  });

  it('lists overdue invoices and records and withdraws a promise to pay', async () => {
    const f = await create();
    expect(text(f)).toContain('INV-1001');
    expect(text(f)).toContain('Rao Pumps');
    expect(text(f)).toContain('₹1,35,000');

    button(f, 'Record promise')!.click();
    f.detectChanges();
    expect(text(f)).toContain('Promised to pay by');
    button(f, 'Save promise')!.click();
    await f.whenStable();

    const sent = promises['record'].mock.calls[0][0];
    expect(sent).toMatchObject({ kind: 'erp', invoiceId: 'inv-1' });
    expect(sent.promisedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    promises['getOverdue'].mockReturnValue(
      of({
        items: [
          {
            ...overdueRow,
            promise: { id: 'p-1', promisedDate: '2026-12-20T00:00:00', status: 'Standing' },
          },
        ],
      }),
    );
    await (f.componentInstance as unknown as { loadOverdue(): Promise<void> }).loadOverdue();
    f.detectChanges();
    expect(text(f)).toContain('Promised');

    button(f, 'Cancel promise')!.click();
    await f.whenStable();
    expect(promises['cancel']).toHaveBeenCalledWith('p-1');
  });

  it('records that a customer says they paid, shows it as being checked, and withdraws it', async () => {
    const f = await create();

    button(f, 'Customer says paid')!.click();
    f.detectChanges();
    expect(text(f)).toContain('Days to look for the payment');
    button(f, 'Record payment claim')!.click();
    await f.whenStable();

    // The default is three days, and nothing is sent that the person did not fill in.
    const sent = promises['recordClaim'].mock.calls[0][0];
    expect(sent).toMatchObject({
      kind: 'erp',
      invoiceId: 'inv-1',
      verifyDays: 3,
      paidOn: null,
      reference: null,
    });

    promises['getOverdue'].mockReturnValue(
      of({
        items: [
          {
            ...overdueRow,
            claim: {
              id: 'c-1',
              verifyUntil: '2026-12-16T00:00:00',
              reference: 'UTR998877',
              status: 'Pending',
            },
          },
        ],
      }),
    );
    await (f.componentInstance as unknown as { loadOverdue(): Promise<void> }).loadOverdue();
    f.detectChanges();
    expect(text(f)).toContain('Checking payment');
    expect(text(f)).toContain('UTR998877');

    button(f, 'Withdraw claim')!.click();
    await f.whenStable();
    expect(promises['cancelClaim']).toHaveBeenCalledWith('c-1');
  });

  it('flags a payment that did not show up in the days given', async () => {
    promises['getOverdue'].mockReturnValue(
      of({
        items: [
          {
            ...overdueRow,
            claim: { id: 'c-2', verifyUntil: '2026-12-10T00:00:00', status: 'NotReceived' },
          },
        ],
      }),
    );
    const f = await create();
    expect(text(f)).toContain('Not received');
  });

  it('raises a dispute with the customer note, shows it, and resolves it', async () => {
    const f = await create();

    button(f, 'Raise issue')!.click();
    f.detectChanges();
    expect(text(f)).toContain('What the customer raised');
    const note = f.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    note.value = 'The amount is wrong';
    note.dispatchEvent(new Event('input'));
    f.detectChanges();
    const buttons = [...f.nativeElement.querySelectorAll('button')].filter(
      (b) => (b.textContent ?? '').trim() === 'Raise issue',
    ) as HTMLButtonElement[];
    buttons[buttons.length - 1].click(); // the dialog's own button, after the row's
    await f.whenStable();

    expect(promises['raiseIssue']).toHaveBeenCalledWith({
      kind: 'erp',
      invoiceId: 'inv-1',
      issue: 'Dispute',
      note: 'The amount is wrong',
    });

    promises['getOverdue'].mockReturnValue(
      of({
        items: [
          {
            ...overdueRow,
            issue: {
              id: 'i-1',
              issue: 'Dispute',
              note: 'The amount is wrong',
              holdsReminders: true,
            },
          },
        ],
      }),
    );
    await (f.componentInstance as unknown as { loadOverdue(): Promise<void> }).loadOverdue();
    f.detectChanges();
    expect(text(f)).toContain('Disputed');
    expect(text(f)).toContain('The amount is wrong');

    button(f, 'Resolve issue')!.click();
    await f.whenStable();
    expect(promises['resolveIssue']).toHaveBeenCalledWith('i-1');
  });

  it("shows each invoice's risk tier and the schedule it follows", async () => {
    promises['getOverdue'].mockReturnValue(
      of({
        items: [
          {
            ...overdueRow,
            customerId: 'c-1',
            riskTier: 'high',
            riskReason: 'oldest invoice 65 days overdue',
            scheduleName: 'Firm schedule',
            scheduleScope: 'customer',
            scheduleAssignmentId: 'sa-1',
          },
          {
            ...overdueRow,
            invoiceId: 'inv-2',
            number: 'INV-1002',
            customerId: 'c-2',
            riskTier: 'low',
          },
        ],
      }),
    );
    const f = await create();

    expect(text(f)).toContain('High');
    expect(text(f)).toContain('Firm schedule (this customer)');
    expect(text(f)).toContain('Low');
    expect(text(f)).toContain('Standard');
    expect(
      f.nativeElement.querySelector('[title="oldest invoice 65 days overdue"]'),
    ).not.toBeNull();
  });

  it('says there are no overdue invoices when there are none', async () => {
    promises['getOverdue'].mockReturnValue(of({ items: [] }));
    const f = await create();
    expect(text(f)).toContain('No overdue invoices.');
  });

  describe('more than one schedule', () => {
    const saved = (
      id: string,
      name: string,
      state = AutomationState.Active,
      cfg = '{"days":3}',
    ) => ({
      id,
      name,
      state,
      triggerConfigJson: cfg,
      nodes: rowsToNodes([{ ...newRow('whatsapp', 3), templateId: 't1' }], catalog),
    });

    it('lists every schedule and opens the standard one first', async () => {
      api['getList'].mockReturnValue(
        of({
          items: [
            saved('a-2', 'Key accounts', AutomationState.Active, '{"days":3,"assignedOnly":true}'),
            saved('a-1', DUNNING_AUTOMATION_NAME),
          ],
        }),
      );
      api['get'].mockImplementation((id: string) =>
        of(saved(id, id === 'a-1' ? DUNNING_AUTOMATION_NAME : 'Key accounts')),
      );
      const f = await create();
      expect(f.componentInstance['selectedId']()).toBe('a-1');
      expect(text(f)).toContain('Key accounts (assigned only)');
    });

    it('starts a new schedule empty, for assigned customers only, and saves it as its own automation', async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('blank');
      expect(c['loaded']()).toBeNull();
      expect(c['assignedOnly']()).toBe(true);
      expect(c['rows']()).toEqual([]);

      c['scheduleName'].set('Key accounts');
      c['rows'].set([
        {
          ...newRow('whatsapp', 3),
          templateId: 't1',
          params: ['contact.name', 'due.number', 'due.amount'],
        },
      ]);
      await c['save']();
      expect(api['create']).toHaveBeenCalled();
      const input = api['create'].mock.calls.at(-1)![0];
      expect(input.name).toBe('Key accounts');
      expect(JSON.parse(input.triggerConfigJson)).toEqual({ days: 3, assignedOnly: true });
    });

    it('copies a schedule under a free name', async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('copy');
      expect(c['scheduleName']()).toBe(`${DUNNING_AUTOMATION_NAME} (copy)`);
      expect(c['rows']().length).toBe(1);
    });

    it('refuses a name another schedule already has', async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('copy');
      c['scheduleName'].set(DUNNING_AUTOMATION_NAME.toUpperCase());
      await c['save']();
      expect(api['create']).not.toHaveBeenCalled();
      expect(c['notice']().text).toContain('already a schedule');
    });

    it('warns when two schedules that start for everyone would both be on', async () => {
      api['getList'].mockReturnValue(
        of({
          items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME, state: AutomationState.Active }],
        }),
      );
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('blank');
      c['assignedOnly'].set(false);
      f.detectChanges();
      expect(text(f)).toContain('Another schedule that starts for everyone is on');
    });

    it("starts a new schedule from a preset, with the workspace's reminder template on its WhatsApp steps", async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('gentle');
      expect(c['scheduleName']()).toBe('Gentle reminders');
      expect(c['assignedOnly']()).toBe(true);
      const wa = c['rows']().filter((r: { channel: string }) => r.channel === 'whatsapp');
      expect(wa.length).toBeGreaterThan(0);
      expect(wa.every((r: { templateId: string }) => r.templateId === 't2')).toBe(true);
      expect(wa[0].params).toEqual(['contact.name', 'due.number', 'due.amount', 'due.date']);
    });

    it("numbers a preset's name when the workspace already has one called that", async () => {
      api['getList'].mockReturnValue(
        of({
          items: [
            { id: 'a-1', name: DUNNING_AUTOMATION_NAME },
            { id: 'a-2', name: 'Firm reminders' },
          ],
        }),
      );
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      c['startNew']('firm');
      expect(c['scheduleName']()).toBe('Firm reminders 2');
    });

    it('lets someone without the Automations permissions look but not change', async () => {
      TestBed.overrideProvider(PermissionService, {
        useValue: {
          getGrantedPolicy: (p: string) => p === 'AutoReach.Automations',
          getGrantedPolicy$: () => of(false),
        },
      });
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      expect(text(f)).toContain('Your role can look at these schedules but not change them');
      expect(button(f, 'Save schedule')?.disabled).toBe(true);
      expect(button(f, 'Delete this schedule')).toBeUndefined();
    });

    it('deletes the open schedule once the owner agrees', async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      api['delete'] = vi.fn().mockReturnValue(of(undefined));
      const f = await create();
      await (f.componentInstance as unknown as Record<string, any>)['removeSchedule']();
      expect(confirmed).toHaveBeenCalled();
      expect(api['delete']).toHaveBeenCalledWith('a-1');
    });

    it('puts a customer on the open schedule and takes them off again', async () => {
      api['getList'].mockReturnValue(of({ items: [{ id: 'a-1', name: DUNNING_AUTOMATION_NAME }] }));
      api['get'].mockReturnValue(of(saved('a-1', DUNNING_AUTOMATION_NAME)));
      const f = await create();
      const c = f.componentInstance as unknown as Record<string, any>;
      await c['assignCustomer']({ id: 'c-9', label: 'Rao Pumps' });
      expect(schedules['assign']).toHaveBeenCalledWith({
        scope: 'customer',
        customerId: 'c-9',
        automationId: 'a-1',
      });
      await c['unassign']('as-1');
      expect(schedules['clear']).toHaveBeenCalledWith('as-1');
    });
  });
});
