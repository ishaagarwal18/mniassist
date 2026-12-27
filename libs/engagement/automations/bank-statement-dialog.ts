import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  BankStatementMatchService,
  type BankMatchDto,
  type BankStatementPreviewDto,
} from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArDialog } from '@autoreach/ui';
import { basisText, chosenMatches, rupeesText } from './bank-statement.logic';

/**
 * Looks for the payments customers say they made in a bank statement saved as CSV. Nothing is posted to the books: a confirmed match only
 * marks the payment claim "found in the bank statement" and keeps its reminders waiting a while longer, until the accounts system shows the
 * invoice as paid. Matches the screen is sure of are ticked; a credit that names the invoice but for another amount is left unticked.
 */
@Component({
  selector: 'ar-bank-statement-dialog',
  imports: [FormsModule, ArButton, ArDialog, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog title="Match a bank statement" (dismiss)="closed.emit()">
      <p>
        Choose your bank statement as a CSV file. Credits are matched to invoices where a customer
        says they have paid. Nothing is posted: confirming only marks the payment as found in the
        bank and keeps its reminders waiting.
      </p>
      @if (error(); as e) {
        <ar-banner tone="bad">{{ e }}</ar-banner>
      }
      <input
        type="file"
        accept=".csv,text/csv"
        aria-label="Bank statement CSV"
        [disabled]="busy()"
        (change)="read($event)"
      />
      @if (preview(); as p) {
        <p>
          {{ p.credits }} credits read from {{ p.rowsRead }} rows; {{ p.claimsChecked }} payment
          claims checked.
        </p>
        @for (problem of p.problems; track $index) {
          <ar-banner tone="warn">{{ problem }}</ar-banner>
        }
        @if (p.matches.length === 0) {
          <p>No credit matches a payment claim.</p>
        } @else {
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Credit</th>
                <th>Matched by</th>
              </tr>
            </thead>
            <tbody>
              @for (m of p.matches; track m.claimId) {
                <tr>
                  <td>
                    <input
                      type="checkbox"
                      [attr.aria-label]="'Confirm ' + m.invoiceNumber"
                      [ngModel]="ticked()[m.claimId]"
                      (ngModelChange)="tick(m, $event)"
                    />
                  </td>
                  <td>
                    {{ m.invoiceNumber }}<br />
                    <small>due {{ rupees(m.amountDueInPaise) }}</small>
                  </td>
                  <td>{{ m.customerName }}</td>
                  <td>
                    {{ rupees(m.amountInPaise) }} on {{ m.creditDate ?? 'an unknown day' }}<br />
                    <small>{{ m.narration }}</small>
                  </td>
                  <td>
                    {{ basis(m) }}
                    @if (m.remainingInPaise) {
                      <br /><small>{{ rupees(m.remainingInPaise) }} would still be owing</small>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      }
      <div dialogActions>
        <button ar-button variant="ghost" (click)="closed.emit()">Close</button>
        <button
          ar-button
          variant="primary"
          [disabled]="busy() || chosenCount() === 0"
          (click)="apply()"
        >
          Confirm {{ chosenCount() }} found in bank
        </button>
      </div>
    </ar-dialog>
  `,
})
export class BankStatementDialog {
  private readonly api = inject(BankStatementMatchService);
  private readonly toasts = inject(ToastService);

  readonly closed = output<void>();
  /** Emitted after claims were marked, so the list can reload. */
  readonly applied = output<number>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly preview = signal<BankStatementPreviewDto | null>(null);
  protected readonly ticked = signal<Record<string, boolean>>({});

  protected readonly rupees = rupeesText;
  protected readonly basis = (m: BankMatchDto) => basisText(m.basis);

  protected chosenCount(): number {
    const p = this.preview();
    return p ? chosenMatches(p.matches, this.ticked()).length : 0;
  }

  protected tick(m: BankMatchDto, on: boolean): void {
    this.ticked.update((t) => ({ ...t, [m.claimId]: on }));
  }

  protected async read(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(null);
    this.preview.set(null);
    if (file.size > 1_900_000) {
      this.error.set('That file is too large. Upload one month of the statement at a time.');
      return;
    }

    this.busy.set(true);
    try {
      const p = await firstValueFrom(this.api.preview({ csv: await file.text() }));
      this.preview.set(p);
      this.ticked.set(Object.fromEntries(p.matches.map((m) => [m.claimId, m.isSafe])));
    } catch (e) {
      this.error.set(readApiError(e, 'The statement could not be read.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async apply(): Promise<void> {
    const p = this.preview();
    if (!p) return;
    const chosen = chosenMatches(p.matches, this.ticked());
    this.busy.set(true);
    this.error.set(null);
    try {
      const marked = await firstValueFrom(this.api.apply({ matches: chosen }));
      this.toasts.success(
        `${marked} payment${marked === 1 ? '' : 's'} marked as found in the bank.`,
        'Payment reminders',
      );
      this.applied.emit(marked);
      this.closed.emit();
    } catch (e) {
      this.error.set(readApiError(e, 'The matches could not be saved.'));
    } finally {
      this.busy.set(false);
    }
  }
}
