import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CollectionCalendarService } from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArDialog } from '@autoreach/ui';
import { TIME_ZONES, WEEK } from './auto-reply.logic';
import { calendarForm, calendarInput, type CalendarForm } from './collection-controls.logic';

/**
 * The days payment follow-ups avoid: weekly days off and holidays for collections, kept apart from the Auto-replies business hours.
 * Until one is saved, collections follow the Auto-replies calendar. A step set to "wait for the next open day" uses it.
 */
@Component({
  selector: 'ar-collection-calendar-dialog',
  imports: [FormsModule, ArButton, ArDialog, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog title="Collection calendar" (dismiss)="closed.emit()">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      @if (form(); as f) {
        @if (own()) {
          <p>Payment reminders use this calendar.</p>
        } @else {
          <p>
            You have not set one yet, so payment reminders follow the business hours and holidays in
            Auto-replies. Saving creates a calendar just for collections.
          </p>
        }
        <label>
          Time zone
          <select [ngModel]="f.timeZoneId" (ngModelChange)="patch({ timeZoneId: $event })">
            @for (z of zones; track z.id) {
              <option [value]="z.id">{{ z.label }}</option>
            }
          </select>
        </label>
        <fieldset>
          <legend>Days payment reminders may go</legend>
          @for (w of week; track w.day) {
            <label>
              <input
                type="checkbox"
                [ngModel]="f.open[w.day]"
                (ngModelChange)="setDay(w.day, $event)"
              />
              {{ w.label }}
            </label>
          }
        </fieldset>
        <fieldset>
          <legend>Holidays</legend>
          @for (h of f.holidays; track $index; let i = $index) {
            <div>
              <input
                type="date"
                aria-label="Holiday date"
                [ngModel]="h.date"
                (ngModelChange)="setHoliday(i, { date: $event })"
              />
              <input
                maxlength="64"
                aria-label="Holiday name"
                placeholder="e.g. Diwali"
                [ngModel]="h.name"
                (ngModelChange)="setHoliday(i, { name: $event })"
              />
              <button ar-button variant="ghost" (click)="removeHoliday(i)">Remove</button>
            </div>
          } @empty {
            <p>No holidays listed.</p>
          }
          <button ar-button variant="ghost" icon="plus" (click)="addHoliday()">Add holiday</button>
        </fieldset>
      }
      <div dialogActions>
        <button ar-button variant="ghost" (click)="closed.emit()">Close</button>
        @if (own()) {
          <button ar-button variant="ghost" [disabled]="busy()" (click)="reset()">
            Use Auto-replies hours
          </button>
        }
        <button ar-button variant="primary" [disabled]="busy() || !form()" (click)="save()">
          Save calendar
        </button>
      </div>
    </ar-dialog>
  `,
})
export class CollectionCalendarDialog {
  private readonly api = inject(CollectionCalendarService);
  private readonly toasts = inject(ToastService);

  readonly closed = output<void>();

  protected readonly zones = TIME_ZONES;
  protected readonly week = WEEK;
  protected readonly form = signal<CalendarForm | null>(null);
  protected readonly own = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const dto = await firstValueFrom(this.api.get());
      this.own.set(dto.isOwn);
      this.form.set(calendarForm(dto));
    } catch (e) {
      this.error.set(readApiError(e, 'The calendar could not be loaded.'));
    }
  }

  protected patch(p: Partial<CalendarForm>): void {
    this.form.update((f) => (f ? { ...f, ...p } : f));
  }

  protected setDay(day: number, open: boolean): void {
    this.form.update((f) => (f ? { ...f, open: { ...f.open, [day]: open } } : f));
  }

  protected setHoliday(i: number, p: { date?: string; name?: string }): void {
    this.form.update((f) =>
      f ? { ...f, holidays: f.holidays.map((h, j) => (j === i ? { ...h, ...p } : h)) } : f,
    );
  }

  protected addHoliday(): void {
    this.form.update((f) => (f ? { ...f, holidays: [...f.holidays, { date: '', name: '' }] } : f));
  }

  protected removeHoliday(i: number): void {
    this.form.update((f) => (f ? { ...f, holidays: f.holidays.filter((_, j) => j !== i) } : f));
  }

  protected async save(): Promise<void> {
    const f = this.form();
    if (!f) return;
    const input = calendarInput(f);
    if (typeof input === 'string') {
      this.error.set(input);
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.update(input));
      this.toasts.success('Collection calendar saved.');
      this.closed.emit();
    } catch (e) {
      this.error.set(readApiError(e, 'The calendar could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async reset(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.reset());
      this.toasts.success('Payment reminders follow the Auto-replies hours again.');
      this.closed.emit();
    } catch (e) {
      this.error.set(readApiError(e, 'The calendar could not be reset.'));
    } finally {
      this.busy.set(false);
    }
  }
}
