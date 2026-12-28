import { errorMessage } from '@autoreach/core/util/error-message';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { TemplateService } from '@autoreach/core/services/template.service';

import {
  QuotationSignatureService,
  SignatureRequestDto,
  SignatureRequestStatus,
  SigningDeliveryDto,
} from '@autoreach/api/pipeline';
import { ArButton, ArChip, ArDialog, ArLoadFailed } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { ChipTone } from '@autoreach/ui/chip';
import {
  SIGNATURE_STATUS_LABEL,
  apiMessage,
  mailtoShareLink,
  shareText,
  signingUrl,
  whatsappShareLink,
} from '@autoreach/platform';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';

const TONE: Record<SignatureRequestStatus, ChipTone> = {
  [SignatureRequestStatus.Pending]: 'amber',
  [SignatureRequestStatus.Signed]: 'good',
  [SignatureRequestStatus.Declined]: 'bad',
  [SignatureRequestStatus.Expired]: 'warn',
  [SignatureRequestStatus.Voided]: 'neutral',
};

/**
 * Asking a customer to sign a quotation. Makes a link (shown once, since only its hash is kept), offers to send it by WhatsApp or
 * email from the person's own apps, and lists every request made on the quotation with where it stands.
 */
@Component({
  selector: 'ar-quote-signature-dialog',
  imports: [ArLoadFailed, ArDialog, ArButton, ArChip, ArSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog [title]="'Signature · ' + reference()" (dismiss)="closed.emit()">
      @if (canRequest()) {
        <p class="qs__note">
          Send the customer a link to read this quotation and sign it. Signing accepts it and marks
          it won. If you change the quotation afterwards, the link stops working.
        </p>

        <label class="ar-field">
          <span class="ar-field__label">Who signs</span>
          <input
            required
            maxlength="128"
            id="sig-name"
            class="ar-field__input"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
          />
        </label>
        <div class="ar-field-row">
          <label class="ar-field">
            <span class="ar-field__label"
              >WhatsApp number <span class="ar-field__opt">optional</span></span
            >
            <input
              id="sig-phone"
              class="ar-field__input"
              inputmode="tel"
              [value]="phone()"
              (input)="phone.set($any($event.target).value)"
            />
          </label>
          <label class="ar-field">
            <span class="ar-field__label">Email <span class="ar-field__opt">optional</span></span>
            <input
              id="sig-email"
              class="ar-field__input"
              type="email"
              [value]="email()"
              (input)="email.set($any($event.target).value)"
            />
          </label>
        </div>
        <label class="ar-field qs__narrow">
          <span class="ar-field__label">Link works for (days)</span>
          <input
            required
            min="1"
            max="90"
            id="sig-days"
            class="ar-field__input"
            type="number"
            min="1"
            max="90"
            [value]="days()"
            (input)="days.set(+$any($event.target).value)"
          />
        </label>

        <fieldset class="qs__send">
          <legend class="ar-field__label">Send it for me</legend>
          <label class="qs__chk" for="sig-send-mail">
            <input
              id="sig-send-mail"
              type="checkbox"
              [checked]="sendMail()"
              (change)="sendMail.set($any($event.target).checked)"
            />
            <span>Email the link to the address above</span>
          </label>
          <label class="qs__chk" for="sig-send-wa">
            <input
              id="sig-send-wa"
              type="checkbox"
              [checked]="sendWa()"
              (change)="sendWa.set($any($event.target).checked)"
            />
            <span>Send on WhatsApp to the customer's number on file</span>
          </label>
          @if (sendWa()) {
            <label class="ar-field">
              <span class="ar-field__label"
                >Approved template
                <span class="ar-field__opt">3 variables: name, quote reference, link</span></span
              >
              <select
                id="sig-template"
                class="ar-field__input"
                [value]="templateId()"
                (change)="templateId.set($any($event.target).value)"
              >
                <option value="">
                  Send the PDF with the link (only inside the 24-hour window)
                </option>
                @for (t of templateChoices(); track t.id) {
                  <option [value]="t.id" [selected]="t.id === templateId()">
                    {{ t.name }} · {{ t.language }} ·
                    {{ t.headerKind === 'document' ? 'attaches the PDF' : 'text only, no PDF' }}
                  </option>
                }
              </select>
            </label>
          }
          <label class="qs__chk" for="sig-code">
            <input
              id="sig-code"
              type="checkbox"
              [checked]="needCode()"
              (change)="needCode.set($any($event.target).checked)"
            />
            <span>Ask the signer for a one-time code we email them (needs an email address)</span>
          </label>
          <p class="qs__note">
            The quotation PDF goes with the link: attached to the email, and on WhatsApp as the
            document (outside the 24-hour window only with a template that has a document header).
            WhatsApp goes only to a customer who has agreed to be messaged. If something cannot be
            sent, you are told why and can still copy the link.
          </p>
        </fieldset>

        @if (delivery(); as d) {
          @if (sendMail()) {
            <p class="qs__res" [class.qs__res--bad]="!d.emailSent">
              {{
                d.emailSent
                  ? 'Emailed to ' + email() + '.'
                  : 'Email not sent: ' + (d.emailNote || 'unknown reason')
              }}
            </p>
          }
          @if (sendWa()) {
            <p class="qs__res" [class.qs__res--bad]="!d.whatsAppSent">
              {{
                d.whatsAppSent
                  ? 'Sent on WhatsApp.'
                  : 'WhatsApp not sent: ' + (d.whatsAppNote || 'unknown reason')
              }}
            </p>
          }
        }

        @if (link(); as url) {
          <div class="qs__link">
            <p class="qs__note">
              <strong>The link.</strong> It is shown once. Copy it now, or send it from here.
            </p>
            <input
              class="ar-field__input ar-mono"
              readonly
              aria-label="Signing link"
              [value]="url"
              (focus)="$any($event.target).select()"
            />
            <div class="qs__row">
              <button ar-button type="button" variant="ghost" (click)="copy(url)">
                {{ copied() ? 'Copied' : 'Copy link' }}
              </button>
              @if (whatsapp(); as href) {
                <button ar-button type="button" variant="ghost" (click)="share(href)">
                  Send on WhatsApp
                </button>
              }
              @if (mail(); as href) {
                <button ar-button type="button" variant="ghost" (click)="share(href)">
                  Send by email
                </button>
              }
            </div>
          </div>
        }
      } @else {
        <p class="qs__note">
          {{ cannotRequestReason() }}
        </p>
      }

      @if (error(); as msg) {
        <p class="qs__err">{{ msg }}</p>
      }

      @if (loadError(); as e) {
        <ar-load-failed [message]="e" (retry)="loadHistory()" />
      }
      @if (history().length) {
        <h3 class="qs__h">Requests on this quotation</h3>
        <ul class="qs__list">
          @for (r of history(); track r.id) {
            <li class="qs__item">
              <div class="qs__item-main">
                <ar-chip [tone]="tone(r.status)">{{ label(r.status) }}</ar-chip>
                <span>{{ r.signerName }}</span>
                <span class="qs__sub">rev {{ r.revisionNumber }} · {{ when(r.creationTime) }}</span>
              </div>
              <p class="qs__sub">
                @switch (r.status) {
                  @case (Status.Signed) {
                    Signed by {{ r.signedName }} on {{ when(r.signedAtUtc)
                    }}{{ r.hasDrawnSignature ? ', with a drawn signature' : '' }}.
                  }
                  @case (Status.Declined) {
                    Declined {{ when(r.declinedAtUtc)
                    }}{{ r.declineReason ? ': ' + r.declineReason : '.' }}
                  }
                  @case (Status.Pending) {
                    {{
                      r.viewedAtUtc ? 'Opened ' + when(r.viewedAtUtc) + '. ' : 'Not opened yet. '
                    }}Link works until {{ when(r.expiresAtUtc) }}.
                  }
                  @case (Status.Voided) {
                    Withdrawn, or the quotation changed after it was sent.
                  }
                  @default {
                    The link ran out on {{ when(r.expiresAtUtc) }}.
                  }
                }
              </p>
              @if (r.status === Status.Pending) {
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  [disabled]="busy()"
                  (click)="withdraw(r)"
                >
                  Withdraw
                </button>
              }
            </li>
          }
        </ul>
      }

      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit()">Close</button>
        @if (canRequest()) {
          <button ar-button type="button" variant="primary" [disabled]="busy()" (click)="request()">
            {{ busy() ? 'Working…' : link() ? 'Make a new link' : 'Create link' }}
          </button>
        }
      </div>
    </ar-dialog>
  `,
  styles: `
    .qs__note {
      margin: 0 0 var(--ar-space-2h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-600);
    }
    .qs__narrow {
      max-width: 180px;
    }
    .qs__send {
      margin: var(--ar-space-3) 0 0;
      padding: var(--ar-space-2h) var(--ar-space-3);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .qs__chk {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-700);
    }
    .qs__res {
      margin: var(--ar-space-2) 0 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-teal-600);
    }
    .qs__res--bad {
      color: var(--ar-red-600);
    }
    .qs__err {
      margin: var(--ar-space-2) 0;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      background: var(--ar-red-100);
      color: var(--ar-red-600);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
    }
    .qs__link {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      margin: var(--ar-space-3) 0;
      padding: var(--ar-space-3);
      background: var(--ar-bg-100);
      border-radius: var(--ar-radius-control);
    }
    .qs__link .qs__note {
      margin: 0;
    }
    .qs__row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-1h);
    }
    .qs__h {
      margin: var(--ar-space-4) 0 var(--ar-space-1h);
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .qs__list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .qs__item {
      padding: var(--ar-space-2h) var(--ar-space-3);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control);
    }
    .qs__item-main {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-2);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-800);
    }
    .qs__sub {
      margin: var(--ar-space-1) 0 0;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-400);
    }
    .qs__item-main .qs__sub {
      margin: 0;
    }
  `,
})
export class ArQuoteSignatureDialog implements OnInit {
  private readonly dialogs = inject(ConfirmService);
  private readonly api = inject(QuotationSignatureService);
  private readonly templates = inject(TemplateService);

  readonly quotationId = input.required<string>();
  readonly reference = input.required<string>();
  /** The quotation is issued or revised: the only states a customer can sign in. */
  readonly open = input(true);
  /** A name to start the form with, when the customer is known. */
  readonly signerName = input('');
  readonly closed = output<void>();

  protected readonly Status = SignatureRequestStatus;

  protected readonly name = signal('');
  protected readonly phone = signal('');
  protected readonly email = signal('');
  protected readonly days = signal(14);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly history = signal<SignatureRequestDto[]>([]);
  protected readonly loadError = signal<string | null>(null);
  protected readonly link = signal<string | null>(null);
  protected readonly copied = signal(false);
  protected readonly sendMail = signal(false);
  protected readonly sendWa = signal(false);
  protected readonly needCode = signal(false);
  protected readonly templateId = signal('');
  protected readonly delivery = signal<SigningDeliveryDto | null>(null);
  /** Only approved templates with the three variables the message fills in. */
  protected readonly templateChoices = computed(() =>
    this.templates.all().filter((t) => t.status === 'approved' && t.variableCount === 3),
  );

  protected readonly canRequest = computed(() => this.open());
  protected readonly cannotRequestReason = computed(() =>
    this.history().some((r) => r.status === SignatureRequestStatus.Signed)
      ? 'This quotation has been signed.'
      : 'Only an issued quotation can be sent for signature. Issue it first.',
  );

  private readonly text = computed(() => {
    const url = this.link();
    return url ? shareText(this.reference(), this.name().trim() || 'there', url) : '';
  });
  protected readonly whatsapp = computed(() =>
    this.link() ? whatsappShareLink(this.phone(), this.text()) : null,
  );
  protected readonly mail = computed(() =>
    this.link()
      ? mailtoShareLink(
          this.email(),
          `Quotation ${this.reference()} for your signature`,
          this.text(),
        )
      : null,
  );

  async ngOnInit(): Promise<void> {
    this.name.set(this.signerName());
    await this.loadHistory();
  }

  protected async loadHistory(): Promise<void> {
    this.loadError.set(null);
    try {
      this.history.set(await firstValueFrom(this.api.getForQuotation(this.quotationId())));
    } catch (e: unknown) {
      this.history.set([]);
      this.loadError.set(errorMessage(e, 'The signature requests could not be loaded.'));
    }
  }

  protected tone(s: SignatureRequestStatus | undefined): ChipTone {
    return TONE[s ?? SignatureRequestStatus.Pending];
  }
  protected label(s: SignatureRequestStatus | undefined): string {
    return SIGNATURE_STATUS_LABEL[s ?? SignatureRequestStatus.Pending];
  }
  protected when(iso: string | null | undefined): string {
    return iso
      ? new Date(iso).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';
  }

  protected async request(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.copied.set(false);
    this.delivery.set(null);
    try {
      const made = await firstValueFrom(
        this.api.request(this.quotationId(), {
          signerName: this.name().trim(),
          signerPhone: this.phone().trim() || null,
          signerEmail: this.email().trim() || null,
          validForDays: Math.min(90, Math.max(1, Math.round(this.days()) || 14)),
          sendByEmail: this.sendMail(),
          sendByWhatsApp: this.sendWa(),
          whatsAppTemplateId: this.sendWa() && this.templateId() ? this.templateId() : null,
          requireVerificationCode: this.needCode(),
        }),
      );
      this.delivery.set(made.delivery ?? null);
      this.link.set(made.signingPath ? signingUrl(window.location.origin, made.signingPath) : null);
      await this.loadHistory();
    } catch (e: unknown) {
      this.error.set(apiMessage(e, 'The signing link could not be made.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async withdraw(r: SignatureRequestDto): Promise<void> {
    if (
      !r.id ||
      !(await this.dialogs.confirm({
        title: 'Withdraw this signature request?',
        message: 'Its link stops working. You can send a new request later.',
        confirmText: 'Withdraw',
        tone: 'danger',
      }))
    )
      return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.void(r.id));
      this.link.set(null);
      await this.loadHistory();
    } catch (e: unknown) {
      this.error.set(apiMessage(e, 'The request could not be withdrawn.'));
    } finally {
      this.busy.set(false);
    }
  }

  /** Opens the person's own WhatsApp or mail app with the message ready. Nothing is sent from here. */
  protected share(href: string): void {
    if (href.startsWith('mailto:')) window.location.href = href;
    else window.open(href, '_blank', 'noopener');
  }

  protected async copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
    } catch {
      this.error.set('Copying was blocked by the browser. Select the link and copy it.');
    }
  }
}
