import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CollectionCalendarService } from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArDialog } from '@autoreach/ui';
import { CollectionCalendarDialog } from './collection-calendar-dialog';

@Component({
  selector: 'ar-dialog',
  template: '<ng-content /><ng-content select="[dialogActions]" />',
})
class TestDialog {
  readonly title = input<string>();
  readonly dismiss = output<void>();
}

const calendar = (isOwn: boolean) => ({
  isOwn,
  timeZoneId: 'Asia/Kolkata',
  days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    day,
    isOpen: day !== 0,
    opens: '09:30',
    closes: '18:30',
  })),
  holidays: [{ date: '2026-12-25', name: 'Christmas' }],
});

describe('CollectionCalendarDialog', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  const toast = { success: vi.fn(), error: vi.fn() };

  function setup(isOwn: boolean) {
    api = {
      get: vi.fn().mockReturnValue(of(calendar(isOwn))),
      update: vi.fn().mockReturnValue(of(calendar(true))),
      reset: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      imports: [CollectionCalendarDialog],
      providers: [
        { provide: CollectionCalendarService, useValue: api },
        { provide: ToastService, useValue: toast },
      ],
    }).overrideComponent(CollectionCalendarDialog, {
      remove: { imports: [ArDialog] },
      add: { imports: [TestDialog] },
    });
  }

  async function open() {
    const fixture = TestBed.createComponent(CollectionCalendarDialog);
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    return { fixture, closed: () => closed };
  }

  const buttonOf = (f: { nativeElement: HTMLElement }, label: string) =>
    [...f.nativeElement.querySelectorAll('button')].find(
      (b) => (b.textContent ?? '').trim() === label,
    ) as HTMLButtonElement | undefined;

  beforeEach(() => TestBed.resetTestingModule());

  it('says collections follow the Auto-replies hours until a calendar of its own is saved', async () => {
    setup(false);
    const { fixture } = await open();
    expect(fixture.nativeElement.textContent).toContain('You have not set one yet');
    expect(buttonOf(fixture, 'Use Auto-replies hours')).toBeUndefined();
  });

  it('shows the saved weekdays and holidays and saves a changed calendar', async () => {
    setup(true);
    const { fixture, closed } = await open();
    expect(fixture.nativeElement.textContent).toContain('Payment reminders use this calendar.');
    expect(fixture.nativeElement.querySelectorAll('input[type="checkbox"]').length).toBe(7);

    (fixture.componentInstance as unknown as { setDay(d: number, open: boolean): void }).setDay(
      6,
      false,
    );
    fixture.detectChanges();
    buttonOf(fixture, 'Save calendar')!.click();
    await fixture.whenStable();

    const sent = api['update'].mock.calls[0][0];
    expect(sent.timeZoneId).toBe('Asia/Kolkata');
    expect(sent.days.find((d: { day: number }) => d.day === 6).isOpen).toBe(false);
    expect(sent.holidays).toEqual([{ date: '2026-12-25', name: 'Christmas' }]);
    expect(closed()).toBe(1);
  });

  it('refuses a week with every day closed and says why', async () => {
    setup(true);
    const { fixture } = await open();
    const instance = fixture.componentInstance as unknown as {
      setDay(d: number, open: boolean): void;
    };
    for (let d = 0; d < 7; d++) instance.setDay(d, false);
    fixture.detectChanges();
    buttonOf(fixture, 'Save calendar')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(api['update']).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Leave at least one weekday open.');
  });

  it('goes back to the Auto-replies hours', async () => {
    setup(true);
    const { fixture, closed } = await open();
    buttonOf(fixture, 'Use Auto-replies hours')!.click();
    await fixture.whenStable();
    expect(api['reset']).toHaveBeenCalled();
    expect(closed()).toBe(1);
  });
});
