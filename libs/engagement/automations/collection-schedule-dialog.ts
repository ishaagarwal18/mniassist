import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  CollectionScheduleService,
  type OverdueInvoiceDto,
  type ScheduleChoiceDto,
} from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArDialog } from '@autoreach/ui';
import { assignInput } from './collection-controls.logic';

/**
 * Gives one invoice, or all of a customer's invoices, a different payment-reminder schedule from the standard one. The schedule is another
 * "Invoice overdue" automation built in the automation builder; set "Starts for" to only assigned customers and invoices there so it does not start
 * for everyone. It applies to reminder journeys not yet started: one already running carries on as it is.
 */
@Component({
  selector: 'ar-collection-schedule-dialog',
  imports: [FormsModule, ArButton, ArDialog, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog title="Reminder schedule" (dismiss)="closed.emit(false)">
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      <p translate="no">{{ invoice().number }} · {{ invoice().customerName }}</p>
      <label>
        Apply to
        <select [ngModel]="scope()" (ngModelChange)="scope.set($event)">
          <option value="invoice">This invoice only</option>
          <option value="customer">All of this customer's invoices</option>
        </select>
      </label>
      <label>
        Schedule
        <select [ngModel]="choice()" (ngModelChange)="choice.set($event)">
          <option value="">Standard schedule</option>
          @for (c of choices(); track c.id) {
            <option [value]="c.id" translate="no">
              {{ c.name }}{{ c.state === 'Active' ? '' : ' (' + c.state + ')' }}
            </option>
          }
        </select>
      </label>
      @if (!choices().length) {
        <p>
          There is no other schedule yet. Build one as an "Invoice overdue" automation in the
          automation builder and set "Starts for" to "Only customers and invoices assigned to this
          schedule".
        </p>
      }
      <p>
        It applies to reminders not yet started. A reminder journey already running carries on as it
        is.
      </p>
      <div dialogActions>
        <button ar-button variant="ghost" (click)="closed.emit(false)">Close</button>
        @if (invoice().scheduleAssignmentId) {
          <button ar-button variant="ghost" [disabled]="busy()" (click)="clear()">
            Back to the standard schedule
          </button>
        }
        <button ar-button variant="primary" [disabled]="busy() || !choice()" (click)="save()">
          Use this schedule
        </button>
      </div>
    </ar-dialog>
  `,
})
export class CollectionScheduleDialog {
  private readonly api = inject(CollectionScheduleService);
  private readonly toasts = inject(ToastService);

  readonly invoice = input.required<OverdueInvoiceDto>();
  /** Emits true when an assignment was saved or cleared, so the list can reload. */
  readonly closed = output<boolean>();

  protected readonly choices = signal<ScheduleChoiceDto[]>([]);
  protected readonly scope = signal<'invoice' | 'customer'>('invoice');
  protected readonly choice = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly canSave = computed(() => !!this.choice());

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.choices.set((await firstValueFrom(this.api.getChoices())).items ?? []);
    } catch (e) {
      this.error.set(readApiError(e, 'The schedules could not be loaded.'));
    }
  }

  protected async save(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(
        this.api.assign(assignInput(this.invoice(), this.scope(), this.choice())),
      );
      this.toasts.success('Schedule assigned.');
      this.closed.emit(true);
    } catch (e) {
      this.error.set(readApiError(e, 'The schedule could not be assigned.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async clear(): Promise<void> {
    const id = this.invoice().scheduleAssignmentId;
    if (!id) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.clear(id));
      this.toasts.success('Back to the standard schedule.');
      this.closed.emit(true);
    } catch (e) {
      this.error.set(readApiError(e, 'The schedule could not be changed.'));
    } finally {
      this.busy.set(false);
    }
  }
}
