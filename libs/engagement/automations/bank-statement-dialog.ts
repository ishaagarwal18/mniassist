import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  BankStatementMatchService,
  type BankMatchDto,
  type BankStatementPreviewDto,
  type BankStatementShapeDto,
} from '@autoreach/api/automation';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArBanner, ArButton, ArDialog } from '@autoreach/ui';
import {
  basisText,
  chosenMatches,
  columnsInput,
  columnsProblem,
  layoutKey,
  rupeesText,
  startingColumns,
  usesAmountColumn,
  type ColumnsForm,
} from './bank-statement.logic';

const SAVED_KEY = 'ar.bank-statement.columns.';

/**
 * Looks for the payments customers say they made in a bank statement saved as CSV. Nothing is posted to the books: a confirmed match only
 * marks the payment claim "found in the bank statement" and keeps its reminders waiting a while longer, until the accounts system shows the
 * invoice as paid. Every bank lays its statement out differently, so after the file is chosen the person checks which column is the date,
 * the description, the reference and the money in; the choice is remembered in this browser for the next statement of the same layout.
 * Matches the screen is sure of are ticked; a credit that names the invoice but for another amount is left unticked.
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
      @if (shape(); as sh) {
        @if (form(); as f) {
          <fieldset>
            <legend>Which column is which in your bank's statement?</legend>
            @if (source() === 'saved') {
              <p>These are the columns you chose last time for a statement like this.</p>
            } @else if (source() === 'detected') {
              <p>These were found from the headings. Change any that are wrong.</p>
            }
            <!-- "Columns not recognised" is about the headings; with the columns chosen last time it only contradicts the line above. -->
            @if (source() !== 'saved' || !sh.columns.length) {
              @for (problem of sh.problems; track $index) {
                <ar-banner tone="warn">{{ problem }}</ar-banner>
              }
            }
            <label>
              Date
              <select [ngModel]="f.date" (ngModelChange)="set({ date: +$event })">
                <option [ngValue]="-1">Choose…</option>
                @for (c of sh.columns; track $index) {
                  <option [ngValue]="$index">{{ c }}</option>
                }
              </select>
            </label>
            <label>
              Description
              <select [ngModel]="f.narration" (ngModelChange)="set({ narration: +$event })">
                <option [ngValue]="-1">None</option>
                @for (c of sh.columns; track $index) {
                  <option [ngValue]="$index">{{ c }}</option>
                }
              </select>
            </label>
            <label>
              Reference or cheque number
              <select [ngModel]="f.reference" (ngModelChange)="set({ reference: +$event })">
                <option [ngValue]="-1">None</option>
                @for (c of sh.columns; track $index) {
                  <option [ngValue]="$index">{{ c }}</option>
                }
              </select>
            </label>
            <label>
              <input
                type="radio"
                name="money"
                [checked]="!amountMode()"
                (change)="useAmount(false)"
              />
              A separate column for money coming in (Credit or Deposit)
            </label>
            <label>
              <input
                type="radio"
                name="money"
                [checked]="amountMode()"
                (change)="useAmount(true)"
              />
              One Amount column with a Dr/Cr column beside it
            </label>
            @if (!amountMode()) {
              <label>
                Money in
                <select [ngModel]="f.credit" (ngModelChange)="set({ credit: +$event })">
                  <option [ngValue]="-1">Choose…</option>
                  @for (c of sh.columns; track $index) {
                    <option [ngValue]="$index">{{ c }}</option>
                  }
                </select>
              </label>
            } @else {
              <label>
                Amount
                <select [ngModel]="f.amount" (ngModelChange)="set({ amount: +$event })">
                  <option [ngValue]="-1">Choose…</option>
                  @for (c of sh.columns; track $index) {
                    <option [ngValue]="$index">{{ c }}</option>
                  }
                </select>
              </label>
              <label>
                Dr/Cr
                <select [ngModel]="f.kind" (ngModelChange)="set({ kind: +$event })">
                  <option [ngValue]="-1">Choose…</option>
                  @for (c of sh.columns; track $index) {
                    <option [ngValue]="$index">{{ c }}</option>
                  }
                </select>
              </label>
            }
            <label>
              Date format
              <select [ngModel]="f.dateFormat" (ngModelChange)="set({ dateFormat: $event })">
                <option value="">Usual day-first formats</option>
                @for (d of sh.dateFormats; track d) {
                  <option [value]="d">{{ d }}</option>
                }
              </select>
            </label>
            @if (sh.sample.length) {
              <table>
                <thead>
                  <tr>
                    @for (c of sh.columns; track $index) {
                      <th>{{ c }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of sh.sample; track $index) {
                    <tr>
                      @for (c of sh.columns; track $index) {
                        <td>{{ row[$index] }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            }
            @if (problem(); as why) {
              <p role="alert">{{ why }}</p>
            }
            <button ar-button variant="primary" [disabled]="busy() || !!problem()" (click)="find()">
              Find matches
            </button>
          </fieldset>
        }
      }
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
  protected readonly shape = signal<BankStatementShapeDto | null>(null);
  protected readonly form = signal<ColumnsForm | null>(null);
  protected readonly source = signal<'saved' | 'detected' | 'none'>('none');
  private csv = '';

  protected readonly rupees = rupeesText;
  protected readonly basis = (m: BankMatchDto) => basisText(m.basis);

  protected amountMode(): boolean {
    const f = this.form();
    return !!f && (usesAmountColumn(f) || f.amount >= 0);
  }

  protected problem(): string | null {
    const f = this.form();
    return f ? columnsProblem(f) : null;
  }

  protected set(patch: Partial<ColumnsForm>): void {
    this.form.update((f) => (f ? { ...f, ...patch } : f));
    this.preview.set(null);
  }

  protected useAmount(on: boolean): void {
    this.set(on ? { credit: -1 } : { amount: -1, kind: -1 });
  }

  protected chosenCount(): number {
    const p = this.preview();
    return p ? chosenMatches(p.matches, this.ticked()).length : 0;
  }

  protected tick(m: BankMatchDto, on: boolean): void {
    this.ticked.update((t) => ({ ...t, [m.claimId]: on }));
  }

  /** Reads the file and shows its columns for the person to check. */
  protected async read(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.error.set(null);
    this.preview.set(null);
    this.shape.set(null);
    this.form.set(null);
    if (file.size > 1_900_000) {
      this.error.set('That file is too large. Upload one month of the statement at a time.');
      return;
    }

    this.busy.set(true);
    try {
      this.csv = await file.text();
      const shape = await firstValueFrom(this.api.inspect({ csv: this.csv }));
      const start = startingColumns(shape, this.saved(shape));
      this.shape.set(shape);
      this.form.set(start.form);
      this.source.set(start.source);
    } catch (e) {
      this.error.set(readApiError(e, 'The statement could not be read.'));
    } finally {
      this.busy.set(false);
    }
  }

  /** Pairs the statement's credits with the payment claims, using the columns as chosen. */
  protected async find(): Promise<void> {
    const f = this.form();
    const shape = this.shape();
    if (!f || !shape || columnsProblem(f)) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const p = await firstValueFrom(this.api.preview({ csv: this.csv, columns: columnsInput(f) }));
      this.preview.set(p);
      this.ticked.set(Object.fromEntries(p.matches.map((m) => [m.claimId, m.isSafe])));
      this.remember(shape, f);
    } catch (e) {
      this.error.set(readApiError(e, 'The statement could not be read.'));
    } finally {
      this.busy.set(false);
    }
  }

  private saved(shape: BankStatementShapeDto): ColumnsForm | null {
    try {
      const raw = localStorage.getItem(SAVED_KEY + layoutKey(shape.columns));
      return raw ? (JSON.parse(raw) as ColumnsForm) : null;
    } catch {
      return null;
    }
  }

  private remember(shape: BankStatementShapeDto, form: ColumnsForm): void {
    try {
      localStorage.setItem(SAVED_KEY + layoutKey(shape.columns), JSON.stringify(form));
    } catch {
      // Private browsing or a full store: the choice is just not remembered.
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
