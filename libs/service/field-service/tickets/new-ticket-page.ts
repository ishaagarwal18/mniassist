import { ArPhoneField } from '@autoreach/ui/phone-field';
import { phoneProblem } from '@autoreach/core/util/phone-countries';
import { toInternationalDigits } from '@autoreach/core/util/phone-digits';
import { readApiError } from '@autoreach/core/util/api-error';
import { AmcContractService } from '@autoreach/api/field-service/amc-contract.service';
import type { AmcContractDto } from '@autoreach/api/field-service/field-service.models';
import { AmcStatus } from '@autoreach/api/manufacturing/manufacturing-enums';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PickerOption } from '@autoreach/core/services/pipeline.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ContactService } from '@autoreach/api/contacts/contact.service';
import {
  CreateFieldServiceTicketDto,
  FieldServiceTicketService,
  ServiceTicketPriority,
  ServiceTicketType,
} from '@autoreach/api/field-service';
import { ArButton, ArCard } from '@autoreach/ui';
import { ArSalesCustomer, SalesCustomerChoice } from '@autoreach/crm';
import { EMPTY_PARTY, defaultShipIndex, shipToText } from '@autoreach/crm';

/**
 * Raise a field service ticket (/field-service/tickets/new). The customer is an account and its contact person, or a contact
 * with no account, chosen from the CRM; the ticket is filed against that contact (as every other ticket is), named after the
 * account when there is one, with the site and phone filled from the account and the contact. `?customer=<contact id>&
 * customerName=…` starts with that customer, as Customer 360 does.
 */
@Component({
  selector: 'ar-new-field-ticket-page',
  imports: [FormsModule, ArTopbar, ArButton, ArCard, ArSalesCustomer, ArPhoneField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      help="Log a breakdown, maintenance visit, installation or calibration job for a customer's machine."
      title="New field service ticket"
      subtitle="Send an engineer for a breakdown, maintenance visit, installation or calibration"
    >
      <button ar-button type="button" variant="ghost" (click)="cancel()">Back to tickets</button>
    </ar-topbar>

    <div class="nt ar-scroll">
      <form class="nt__form" (submit)="$event.preventDefault(); submit()">
        <ar-card heading="Customer">
          <ar-sales-customer [initialCustomer]="initialCustomer" (changed)="onCustomer($event)" />
          <div class="nt__grid">
            <label class="ar-field nt__wide">
              <span class="ar-field__label">Site address <span class="ar-field__req">*</span></span>
              @if (shipTo().length) {
                <select
                  class="ar-field__input"
                  aria-label="Site"
                  (change)="chooseSite(+$any($event.target).value)"
                >
                  @for (s of shipTo(); track $index; let i = $index) {
                    <option [value]="i" [selected]="i === siteIndex()">
                      {{ s.label }}{{ s.isDefault ? ' (default)' : '' }}
                    </option>
                  }
                  <option [value]="-1" [selected]="siteIndex() === -1">
                    Billing address / other…
                  </option>
                </select>
              }
              <textarea
                class="ar-field__input"
                rows="2"
                name="site"
                placeholder="Plant, bay, street, city"
                [(ngModel)]="site"
                (ngModelChange)="siteIndex.set(-1)"
              ></textarea>
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Contact phone</span>
              <ar-phone-field
                format="plus"
                name="phone"
                ariaLabel="Contact phone"
                [(value)]="phone"
              />
              <span class="ar-field__hint">Filled from the contact's WhatsApp number.</span>
            </label>
          </div>
        </ar-card>

        <ar-card heading="Equipment and fault">
          <div class="nt__grid">
            <label class="ar-field">
              <span class="ar-field__label"
                >Equipment model <span class="ar-field__req">*</span></span
              >
              <input
                class="ar-field__input"
                name="model"
                placeholder="e.g. Hydraulic stamping press 400T"
                [(ngModel)]="equipmentModel"
              />
            </label>
            @if (contracts().length) {
              <label class="ar-field">
                <span class="ar-field__label"
                  >Under AMC contract <span class="ar-field__opt">optional</span></span
                >
                <select
                  class="ar-field__input"
                  name="amc"
                  (change)="pickContract($any($event.target).value)"
                >
                  <option value="" [selected]="!amcContractId">Not under a contract</option>
                  @for (c of contracts(); track c.id) {
                    <option [value]="c.id" [selected]="c.id === amcContractId" translate="no">
                      {{ c.contractNumber }} · {{ c.equipmentModel }} ·
                      {{ c.equipmentSerialNumber }}
                    </option>
                  }
                </select>
              </label>
            }
            <label class="ar-field">
              <span class="ar-field__label"
                >Serial number <span class="ar-field__req">*</span></span
              >
              <input
                class="ar-field__input ar-mono"
                name="serial"
                placeholder="e.g. PR-400T-2024-09"
                [(ngModel)]="equipmentSerial"
              />
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Type</span>
              <select class="ar-field__input" name="type" [(ngModel)]="ticketType">
                <option [ngValue]="ServiceTicketType.Breakdown">Breakdown</option>
                <option [ngValue]="ServiceTicketType.PreventiveMaintenance">
                  Preventive maintenance
                </option>
                <option [ngValue]="ServiceTicketType.InstallationCommissioning">
                  Installation and commissioning
                </option>
                <option [ngValue]="ServiceTicketType.Calibration">Calibration</option>
              </select>
            </label>
            <label class="ar-field">
              <span class="ar-field__label">Priority</span>
              <select class="ar-field__input" name="priority" [(ngModel)]="priority">
                <option [ngValue]="ServiceTicketPriority.CriticalEmergency">
                  Critical: production stopped
                </option>
                <option [ngValue]="ServiceTicketPriority.High">High</option>
                <option [ngValue]="ServiceTicketPriority.Medium">Medium</option>
                <option [ngValue]="ServiceTicketPriority.Low">Low</option>
              </select>
            </label>
            <label class="ar-field nt__wide">
              <span class="ar-field__label"
                >What is wrong <span class="ar-field__req">*</span></span
              >
              <textarea
                class="ar-field__input"
                rows="4"
                name="issue"
                placeholder="Error codes, alarms, pressure drops, abnormal vibration…"
                [(ngModel)]="issue"
              ></textarea>
            </label>
            <label class="ar-field">
              <span class="ar-field__label"
                >Ticket number <span class="ar-field__opt">optional</span></span
              >
              <input
                class="ar-field__input ar-mono"
                name="number"
                placeholder="Assigned automatically"
                [(ngModel)]="ticketNumber"
              />
            </label>
          </div>
        </ar-card>

        @if (error(); as e) {
          <p class="nt__error" role="alert">{{ e }}</p>
        }

        <div class="nt__actions">
          <button ar-button type="button" variant="ghost" (click)="cancel()">Cancel</button>
          <button ar-button type="submit" variant="primary" [disabled]="busy()">
            {{ busy() ? 'Raising…' : 'Raise ticket' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    .nt {
      flex: 1;
      min-height: 0;
      padding: var(--ar-space-4h) var(--ar-space-6) var(--ar-space-8);
    }
    .nt__form {
      max-width: var(--ar-page-form);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3h);
    }
    .nt__form ar-card {
      display: block;
    }
    .nt__grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--ar-space-3) var(--ar-space-3h);
      align-items: start;
      margin-top: var(--ar-space-3);
    }
    .nt__grid .ar-field {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-1);
      min-width: 0;
    }
    .nt__wide {
      grid-column: 1 / -1;
    }
    .nt__error {
      margin: 0;
      padding: 0.75rem 1rem;
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-control);
      background: var(--ar-red-100);
      color: var(--ar-bad-600);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .nt__actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--ar-space-2);
    }
    @include bp.small {
      .nt {
        padding: var(--ar-space-3h) var(--ar-space-4) var(--ar-space-6);
      }
      .nt__grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class ArNewFieldTicketPage {
  private readonly router = inject(Router);
  private readonly ticketService = inject(FieldServiceTicketService);
  private readonly contacts = inject(ContactService);
  private readonly toasts = inject(ToastService);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly ServiceTicketType = ServiceTicketType;
  protected readonly ServiceTicketPriority = ServiceTicketPriority;

  /** From Customer 360 or a customer's list: ?customer=<contact id>&customerName=… */
  protected readonly initialCustomer: PickerOption | null = this.query.get('customer')
    ? { id: this.query.get('customer')!, label: this.query.get('customerName') || 'Customer' }
    : null;

  protected readonly choice = signal<SalesCustomerChoice | null>(null);
  protected readonly shipTo = signal<SalesCustomerChoice['party']['shipTo']>([]);
  protected readonly siteIndex = signal(-1);
  protected site = '';
  protected phone = '';
  protected equipmentModel = '';
  protected equipmentSerial = '';
  protected ticketType = ServiceTicketType.Breakdown;
  protected priority = ServiceTicketPriority.High;
  protected issue = '';
  protected ticketNumber = '';

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  private lastPartyAccount: string | null | undefined = undefined;
  private lastContactId: string | null = null;

  /** A new customer: a new account refills the site; a new person refills the phone. */
  private readonly amcApi = inject(AmcContractService);
  /** The customer's live AMC contracts; a ticket under one is billed and tracked against it. */
  protected readonly contracts = signal<AmcContractDto[]>([]);
  protected amcContractId = '';

  private loadContracts(contactId: string | null): void {
    this.contracts.set([]);
    this.amcContractId = '';
    if (!contactId) return;
    this.amcApi.getList({ customerId: contactId, maxResultCount: 100 }).subscribe({
      next: (r) =>
        this.contracts.set(
          (r.items ?? []).filter(
            (c) => c.status === AmcStatus.Active || c.status === AmcStatus.ExpiringSoon,
          ),
        ),
      error: () => this.contracts.set([]),
    });
  }

  protected pickContract(id: string): void {
    this.amcContractId = id;
    const c = this.contracts().find((x) => x.id === id);
    if (!c) return;
    this.equipmentSerial = c.equipmentSerialNumber;
    this.equipmentModel = c.equipmentModel;
    if (!this.site.trim() && c.customerSiteAddress) this.site = c.customerSiteAddress;
  }

  protected onCustomer(choice: SalesCustomerChoice): void {
    this.choice.set(choice);
    this.error.set(null);
    const party = choice.party;
    if (party.accountId !== this.lastPartyAccount) {
      this.lastPartyAccount = party.accountId;
      this.shipTo.set(party.shipTo);
      this.chooseSite(defaultShipIndex(party));
    }
    const contactId = choice.customer?.id ?? null;
    if (contactId !== this.lastContactId) {
      this.lastContactId = contactId;
      void this.fillPhone(contactId);
      this.loadContracts(contactId);
    }
  }

  protected chooseSite(index: number): void {
    this.siteIndex.set(index);
    this.site = shipToText(this.choice()?.party ?? EMPTY_PARTY, index);
  }

  private async fillPhone(contactId: string | null): Promise<void> {
    if (!contactId) return;
    try {
      const c = await firstValueFrom(this.contacts.get(contactId, { skipHandleError: true }));
      if (this.lastContactId === contactId && c.waId) {
        this.phone = c.waId.startsWith('+') ? c.waId : `+${c.waId}`;
      }
    } catch {
      // Typed by hand.
    }
  }

  cancel(): void {
    void this.router.navigateByUrl('/field-service/tickets');
  }

  submit(): void {
    if (this.busy()) return;
    const choice = this.choice();
    const contact = choice?.customer;
    if (!contact) {
      this.error.set(
        choice?.mode === 'contact'
          ? 'Pick the contact this ticket is for.'
          : 'Choose the account and the contact person this ticket is for.',
      );
      return;
    }
    const missing = [
      !this.site.trim() && 'the site address',
      !this.equipmentModel.trim() && 'the equipment model',
      !this.equipmentSerial.trim() && 'the serial number',
      !this.issue.trim() && 'what is wrong',
    ].filter(Boolean);
    if (missing.length) {
      this.error.set(`Fill in ${missing.join(', ')}.`);
      return;
    }

    // The contact's phone, when given, has the length its country allows.
    const phoneIssue = phoneProblem(toInternationalDigits(this.phone));
    if (phoneIssue) {
      this.error.set(`Contact phone: ${phoneIssue}`);
      return;
    }

    const input: CreateFieldServiceTicketDto = {
      ticketNumber: this.ticketNumber.trim() || undefined,
      customerId: contact.id,
      customerName: choice.party.accountName || contact.label,
      customerSiteAddress: this.site.trim(),
      customerContactPhone: this.phone.trim() || undefined,
      equipmentSerialNumber: this.equipmentSerial.trim(),
      equipmentModel: this.equipmentModel.trim(),
      ticketType: this.ticketType,
      priority: this.priority,
      issueDescription: this.issue.trim(),
      amcContractId: this.amcContractId || undefined,
    };

    this.busy.set(true);
    this.error.set(null);

    this.ticketService.create(input).subscribe({
      next: (t) => {
        this.busy.set(false);
        this.toasts.success(`Ticket ${t.ticketNumber} raised.`);
        void this.router.navigateByUrl('/field-service/tickets');
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(readApiError(err, 'The ticket could not be raised.'));
      },
    });
  }
}
