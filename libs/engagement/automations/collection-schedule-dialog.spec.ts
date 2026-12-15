import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionScheduleService, type OverdueInvoiceDto } from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArDialog } from '@autoreach/ui';
import { CollectionScheduleDialog } from './collection-schedule-dialog';

@Component({
  selector: 'ar-dialog',
  template: '<ng-content /><ng-content select="[dialogActions]" />',
})
class TestDialog {
  readonly title = input<string>();
  readonly dismiss = output<void>();
}

const invoice = {
  kind: 'erp',
  invoiceId: 'inv-1',
  number: 'INV-1001',
  customerId: 'cust-1',
  customerName: 'Rao Pumps',
} as OverdueInvoiceDto;

describe('CollectionScheduleDialog', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  const toast = { success: vi.fn(), error: vi.fn() };

  beforeEach(() => {
    api = {
      getChoices: vi.fn().mockReturnValue(
        of({
          items: [
            { id: 'a-1', name: 'Firm schedule', state: 'Active', assignedOnly: true },
            { id: 'a-2', name: 'Gentle schedule', state: 'Draft', assignedOnly: true },
          ],
        }),
      ),
      assign: vi.fn().mockReturnValue(of({ id: 'sa-1' })),
      clear: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [CollectionScheduleDialog],
      providers: [
        { provide: CollectionScheduleService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    }).overrideComponent(CollectionScheduleDialog, {
      remove: { imports: [ArDialog] },
      add: { imports: [TestDialog] },
    });
  });

  async function open(inv: OverdueInvoiceDto = invoice) {
    const fixture = TestBed.createComponent(CollectionScheduleDialog);
    fixture.componentRef.setInput('invoice', inv);
    const closed: boolean[] = [];
    fixture.componentInstance.closed.subscribe((v) => closed.push(v));
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    return { fixture, closed };
  }

  const buttonOf = (f: { nativeElement: HTMLElement }, label: string) =>
    [...f.nativeElement.querySelectorAll('button')].find(
      (b) => (b.textContent ?? '').trim() === label,
    ) as HTMLButtonElement | undefined;

  it('lists the schedules, marking one that is not switched on', async () => {
    const { fixture } = await open();
    const options = [...fixture.nativeElement.querySelectorAll('option')].map((o) =>
      (o as HTMLOptionElement).textContent?.trim(),
    );
    expect(options).toContain('Standard schedule');
    expect(options).toContain('Firm schedule');
    expect(options).toContain('Gentle schedule (Draft)');
  });

  it("gives the invoice only, or all of the customer's invoices, the chosen schedule", async () => {
    const { fixture, closed } = await open();
    const instance = fixture.componentInstance as unknown as {
      scope: { set(v: 'invoice' | 'customer'): void };
      choice: { set(v: string): void };
    };
    instance.choice.set('a-1');
    fixture.detectChanges();
    buttonOf(fixture, 'Use this schedule')!.click();
    await fixture.whenStable();
    expect(api['assign']).toHaveBeenLastCalledWith({
      scope: 'invoice',
      invoiceKind: 'erp',
      invoiceId: 'inv-1',
      automationId: 'a-1',
    });
    expect(closed).toEqual([true]);

    instance.scope.set('customer');
    buttonOf(fixture, 'Use this schedule')!.click();
    await fixture.whenStable();
    expect(api['assign']).toHaveBeenLastCalledWith({
      scope: 'customer',
      customerId: 'cust-1',
      automationId: 'a-1',
    });
  });

  it('cannot be saved until a schedule is chosen', async () => {
    const { fixture } = await open();
    expect(buttonOf(fixture, 'Use this schedule')!.disabled).toBe(true);
  });

  it('puts an invoice back on the standard schedule', async () => {
    const { fixture, closed } = await open({ ...invoice, scheduleAssignmentId: 'sa-9' });
    buttonOf(fixture, 'Back to the standard schedule')!.click();
    await fixture.whenStable();
    expect(api['clear']).toHaveBeenCalledWith('sa-9');
    expect(closed).toEqual([true]);
  });

  it('offers no way back when the invoice already follows the standard schedule', async () => {
    const { fixture } = await open();
    expect(buttonOf(fixture, 'Back to the standard schedule')).toBeUndefined();
  });
});
