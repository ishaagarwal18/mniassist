import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { readApiError } from '@autoreach/core/util/api-error';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { inr } from '@autoreach/core/util/format';
import { HostWalletService, WalletCreditKind } from '@autoreach/api/billing/host-wallet.service';
import { ArButton, ArDialog } from '@autoreach/ui';

/**
 * Platform › Workspaces: add money to a workspace's wallet by hand. A payment received outside the gateways (bank transfer, UPI,
 * cheque) is a top-up with its own tax invoice; a goodwill credit is an adjustment with no invoice. The workspace is told either way.
 */
@Component({
  selector: 'ar-wallet-credit-dialog',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog [title]="'Credit wallet · ' + tenantName()" (dismiss)="closed.emit()">
      <div class="wc">
        <fieldset class="wc__kinds">
          <legend class="wc__k">What is this credit?</legend>
          <label>
            <input
              type="radio"
              name="wc-kind"
              [checked]="kind() === Kinds.PaymentReceived"
              (change)="kind.set(Kinds.PaymentReceived)"
            />
            Payment received (bank transfer, UPI, cheque): a top-up with its own tax invoice, GST
            included in the amount
          </label>
          <label>
            <input
              type="radio"
              name="wc-kind"
              [checked]="kind() === Kinds.Goodwill"
              (change)="kind.set(Kinds.Goodwill)"
            />
            Goodwill credit or correction: no money received, no invoice
          </label>
        </fieldset>

        <label class="ar-field">
          <span class="ar-field__label">Amount (₹)</span>
          <input
            class="ar-field__input"
            type="number"
            min="1"
            max="1000000"
            step="1"
            required
            data-autofocus
            [value]="rupees() || ''"
            (input)="rupees.set(+$any($event.target).value)"
          />
        </label>

        @if (kind() === Kinds.PaymentReceived) {
          <label class="ar-field">
            <span class="ar-field__label">Bank / UPI reference (UTR, cheque no.)</span>
            <input
              class="ar-field__input"
              maxlength="64"
              required
              [value]="reference()"
              (input)="reference.set($any($event.target).value)"
            />
          </label>
        }

        <label class="ar-field">
          <span class="ar-field__label">Note (shown on the workspace's wallet ledger)</span>
          <input
            class="ar-field__input"
            maxlength="200"
            minlength="3"
            required
            [value]="note()"
            (input)="note.set($any($event.target).value)"
          />
        </label>
      </div>
      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Cancel</button>
        <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="save()">
          {{ busy() ? 'Crediting…' : 'Credit ' + (rupees() ? money(rupees() * 100) : 'wallet') }}
        </button>
      </div>
    </ar-dialog>
  `,
  styles: `
    .wc {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3h);
      max-width: 460px;
    }
    .wc__kinds {
      border: 0;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .wc__k {
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-700);
      margin-bottom: var(--ar-space-1);
    }
  `,
})
export class ArWalletCreditDialog {
  private readonly api = inject(HostWalletService);
  private readonly toasts = inject(ToastService);

  readonly tenantId = input.required<string>();
  readonly tenantName = input.required<string>();
  readonly closed = output<void>();

  protected readonly Kinds = WalletCreditKind;
  protected readonly kind = signal<WalletCreditKind>(WalletCreditKind.PaymentReceived);
  protected readonly rupees = signal(0);
  protected readonly reference = signal('');
  protected readonly note = signal('');
  protected readonly busy = signal(false);

  protected money(paise: number): string {
    return inr(paise);
  }

  protected async save(): Promise<void> {
    const amountInPaise = Math.round(this.rupees() * 100);
    if (amountInPaise < 100) {
      this.toasts.warning('Enter an amount of at least ₹1.', 'Credit wallet');
      return;
    }
    this.busy.set(true);
    try {
      const r = await firstValueFrom(
        this.api.credit(
          this.tenantId(),
          {
            amountInPaise,
            kind: this.kind(),
            reference: this.reference().trim() || null,
            note: this.note().trim(),
          },
          { skipHandleError: true },
        ),
      );
      this.toasts.success(
        `${inr(amountInPaise)} added to ${this.tenantName()}. Balance ${inr(r.balanceInPaise)}${
          r.invoiceNumber ? `; invoice ${r.invoiceNumber} issued (paid).` : '.'
        }`,
        'Wallet credited',
      );
      this.closed.emit();
    } catch (e: unknown) {
      this.toasts.error(readApiError(e, 'The wallet could not be credited.'), 'Credit wallet');
    } finally {
      this.busy.set(false);
    }
  }
}
