import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ContactDto } from '@autoreach/api/contacts/models';
import { ContactService } from '@autoreach/api/contacts/contact.service';
import { PrintTemplate } from '@autoreach/api/business/models';
import { SalesInvoiceService } from '@autoreach/api/sales/sales-invoice.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { describeOrderSend, rememberLook, rememberedLook } from '@autoreach/core/util/pdf-look';
import { ArButton, ArDialog } from '@autoreach/ui';

/**
 * Sends an invoice, as a PDF, on WhatsApp and/or by email. The person picks who gets it: the invoice's customer and any other
 * contact of the same customer account (each shown with the email and number the PDF would go to), plus extra email addresses.
 */
@Component({
  selector: 'ar-send-invoice-dialog',
  imports: [ArDialog, ArButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog [title]="'Send ' + invoiceNumber() + ' to the customer'" (dismiss)="closed.emit()">
      <p class="si__note">
        Choose who gets the PDF. WhatsApp takes a document only after the person has messaged in the
        last 24 hours.
      </p>

      <div class="si__channels">
        <label class="si__check">
          <input
            type="checkbox"
            [checked]="whatsApp()"
            (change)="whatsApp.set($any($event.target).checked)"
          />
          <span>On WhatsApp</span>
        </label>
        <label class="si__check">
          <input
            type="checkbox"
            [checked]="email()"
            (change)="email.set($any($event.target).checked)"
          />
          <span>By email</span>
        </label>
      </div>

      <h3 class="si__h">Send to</h3>
      @if (loading()) {
        <p class="si__note">Loading the customer's contacts…</p>
      } @else {
        <ul class="si__list">
          @for (c of contacts(); track c.id) {
            <li>
              <label class="si__check">
                <input
                  type="checkbox"
                  [checked]="picked().has(c.id!)"
                  (change)="toggle(c.id!, $any($event.target).checked)"
                />
                <span class="si__who">
                  <strong>{{ c.displayName || c.waId }}</strong>
                  <span class="si__sub">
                    {{ c.emailAddress || 'no email' }} ·
                    {{ c.waId ? '+' + c.waId : 'no WhatsApp number' }}
                  </span>
                </span>
              </label>
            </li>
          }
        </ul>
      }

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
        <p class="si__err" role="alert">{{ e }}</p>
      }
      <div dialogActions>
        <button ar-button variant="ghost" type="button" (click)="closed.emit()">Cancel</button>
        <button
          ar-button
          variant="primary"
          type="button"
          [disabled]="
            busy() || (!whatsApp() && !email()) || (picked().size === 0 && !extra().trim())
          "
          (click)="send()"
        >
          {{ busy() ? 'Sending…' : 'Send' }}
        </button>
      </div>
    </ar-dialog>
  `,
  styles: `
    .si__note {
      margin: 0 0 var(--ar-space-3);
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-sm);
    }
    .si__channels {
      display: flex;
      gap: var(--ar-space-5);
      margin-bottom: var(--ar-space-2);
    }
    .si__h {
      margin: var(--ar-space-3) 0 var(--ar-space-1h);
      font-size: var(--ar-fs-sm);
      font-weight: 700;
    }
    .si__list {
      list-style: none;
      margin: 0 0 var(--ar-space-3);
      padding: 0;
      max-height: 220px;
      overflow-y: auto;
    }
    .si__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      padding: var(--ar-space-1) 0;
    }
    .si__who {
      display: grid;
    }
    .si__sub {
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .si__err {
      color: var(--ar-red-600, #b91c1c);
      font-size: var(--ar-fs-sm);
    }
  `,
})
export class ArSendInvoiceDialog implements OnInit {
  private readonly api = inject(SalesInvoiceService);
  private readonly contactApi = inject(ContactService);
  private readonly toasts = inject(ToastService);

  readonly invoiceId = input.required<string>();
  readonly invoiceNumber = input.required<string>();
  /** The invoice's own customer, ticked at first. */
  readonly customerId = input.required<string>();
  readonly accountId = input<string | null | undefined>(null);
  readonly closed = output<void>();

  protected readonly contacts = signal<ContactDto[]>([]);
  protected readonly picked = signal<ReadonlySet<string>>(new Set());
  protected readonly loading = signal(true);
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

  async ngOnInit(): Promise<void> {
    try {
      const account = this.accountId();
      const [own, others] = await Promise.all([
        firstValueFrom(this.contactApi.get(this.customerId())),
        account
          ? firstValueFrom(
              this.contactApi.getList({ accountId: account, maxResultCount: 100, skipCount: 0 }),
            )
          : Promise.resolve(null),
      ]);
      const list = [own, ...(others?.items ?? []).filter((c) => c.id !== own.id)];
      this.contacts.set(list);
      this.picked.set(new Set(own.id ? [own.id] : []));
    } catch (e: unknown) {
      this.error.set(readApiError(e, "The customer's contacts could not be loaded."));
    } finally {
      this.loading.set(false);
    }
  }

  protected toggle(id: string, on: boolean): void {
    const next = new Set(this.picked());
    if (on) next.add(id);
    else next.delete(id);
    this.picked.set(next);
  }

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
          this.invoiceId(),
          {
            sendOnWhatsApp: this.whatsApp(),
            sendByEmail: this.email(),
            contactIds: [...this.picked()],
            extraEmails: this.extra()
              .split(/[,;\s]+/)
              .filter(Boolean),
            template: this.look(),
          },
          { skipHandleError: true },
        ),
      );
      const d = describeOrderSend(r);
      if (d.ok) {
        this.toasts.success(d.text, 'Invoice');
        this.closed.emit();
      } else {
        this.toasts.warning(d.text || 'Nothing was sent.', 'Invoice');
        this.error.set(d.text || 'Nothing was sent.');
      }
    } catch (e: unknown) {
      this.error.set(readApiError(e, 'The invoice could not be sent. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
