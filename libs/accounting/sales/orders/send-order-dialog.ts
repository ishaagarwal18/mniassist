import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { PrintTemplate } from '@autoreach/api/business/models';
import { SalesOrderService } from '@autoreach/api/sales/sales-order.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { describeOrderSend, rememberLook, rememberedLook } from '@autoreach/core/util/pdf-look';
import { ArButton, ArDialog } from '@autoreach/ui';

/** Sends a sales order, as a PDF, to its customer on WhatsApp and/or by email, with any other addresses typed in. */
@Component({
  selector: 'ar-send-order-dialog',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog [title]="'Send ' + orderNumber() + ' to the customer'" (dismiss)="closed.emit()">
      <p class="so__note">
        The PDF goes to {{ customerName() || 'the customer' }}. WhatsApp needs their number on file
        and takes a document only after they have messaged in the last 24 hours.
      </p>
      <label class="so__check">
        <input
          type="checkbox"
          [checked]="whatsApp()"
          (change)="whatsApp.set($any($event.target).checked)"
        />
        <span>On WhatsApp</span>
      </label>
      <label class="so__check">
        <input
          type="checkbox"
          [checked]="email()"
          (change)="email.set($any($event.target).checked)"
        />
        <span>By email</span>
      </label>
      <label class="ar-field">
        <span class="ar-field__label"
          >Other email addresses <span class="ar-field__opt">optional, comma separated</span></span
        >
        <input
          class="ar-field__input"
          type="text"
          [value]="extra()"
          (input)="extra.set($any($event.target).value)"
        />
      </label>
      <label class="ar-field">
        <span class="ar-field__label">PDF look</span>
        <select class="ar-field__input" (change)="setLook($any($event.target).value)">
          <option value="" [selected]="look() === null">Default look</option>
          @for (o of looks; track o.value) {
            <option [value]="o.value" [selected]="look() === o.value">{{ o.label }}</option>
          }
        </select>
      </label>
      @if (error(); as e) {
        <p class="so__err" role="alert">{{ e }}</p>
      }
      <div dialogActions>
        <button ar-button variant="ghost" type="button" (click)="closed.emit()">Cancel</button>
        <button
          ar-button
          variant="primary"
          type="button"
          [disabled]="busy() || (!whatsApp() && !email())"
          (click)="send()"
        >
          {{ busy() ? 'Sending…' : 'Send' }}
        </button>
      </div>
    </ar-dialog>
  `,
  styles: `
    .so__note {
      margin: 0 0 var(--ar-space-3);
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-sm);
    }
    .so__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      margin-bottom: var(--ar-space-2);
    }
    .so__err {
      color: var(--ar-red-600, #b91c1c);
      font-size: var(--ar-fs-sm);
    }
  `,
})
export class ArSendOrderDialog {
  private readonly api = inject(SalesOrderService);
  private readonly toasts = inject(ToastService);

  readonly orderId = input.required<string>();
  readonly orderNumber = input.required<string>();
  readonly customerName = input<string>('');
  readonly closed = output<void>();

  protected readonly whatsApp = signal(true);
  protected readonly email = signal(true);
  protected readonly extra = signal('');
  protected readonly look = signal<PrintTemplate | null>(rememberedLook());
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly looks = [
    { value: PrintTemplate.Classic, label: 'Classic' },
    { value: PrintTemplate.Modern, label: 'Modern' },
    { value: PrintTemplate.Compact, label: 'Compact' },
  ];

  protected setLook(value: string): void {
    const look = value === '' ? null : (Number(value) as PrintTemplate);
    this.look.set(look);
    rememberLook(look);
  }

  protected async send(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const r = await firstValueFrom(
        this.api.send(
          this.orderId(),
          {
            sendOnWhatsApp: this.whatsApp(),
            sendByEmail: this.email(),
            extraEmails: this.extra()
              .split(/[,;\s]+/)
              .filter(Boolean),
            template: this.look(),
          },
          { skipHandleError: true },
        ),
      );
      const d = describeOrderSend(r);
      if (d.ok) this.toasts.success(d.text, 'Sales order');
      else this.toasts.warning(d.text || 'Nothing was sent.', 'Sales order');
      if (d.ok) this.closed.emit();
      else this.error.set(d.text);
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The sales order could not be sent. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
