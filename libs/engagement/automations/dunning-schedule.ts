import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  AutomationService,
  CollectionScheduleService,
  PaymentPromiseService,
  type OverdueInvoiceDto,
  type PaymentIssueKind,
  type ScheduleAssignmentDto,
} from '@autoreach/api/automation';
import { ContactService } from '@autoreach/api/contacts/contact.service';
import { AutomationTriggerKind } from '@autoreach/api/messaging';
import { AutomationState } from '@autoreach/api/messaging/automation-state.enum';
import { SmsChannelService, SmsTemplateStatus } from '@autoreach/api/sms/sms-channel.service';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { TemplateService } from '@autoreach/core/services/template.service';
import { ArContactPicker } from '@autoreach/communication';
import { PickerOption } from '@autoreach/core/services/contact-lookup.service';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { anchorsOf } from '@autoreach/core/models/automation-graph';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArCard, ArChip, ArDialog } from '@autoreach/ui';
import { CollectionCalendarDialog } from './collection-calendar-dialog';
import { BankStatementDialog } from './bank-statement-dialog';
import { riskTone, scheduleLabel } from './collection-controls.logic';
import { CollectionScheduleDialog } from './collection-schedule-dialog';
import {
  CHANNEL_LABEL,
  DUNNING_AUTOMATION_NAME,
  DUE_MAX_DAYS_BEFORE,
  DUNNING_FIELDS,
  DunningCatalog,
  DunningChannel,
  DunningRow,
  SCHEDULE_PRESETS,
  STANDARD_SCHEDULE_LABEL,
  ScheduleSummary,
  TIER_CHOICES,
  dunningProblems,
  fitParams,
  newRow,
  nodesToRows,
  otherEveryoneSchedules,
  pickReminderTemplate,
  readAssignedOnly,
  rowsToNodes,
  scheduleConfigJson,
  scheduleNameProblem,
  sortRows,
  starterRows,
  triggerDays,
} from './dunning-schedule.logic';

interface Loaded {
  id: string;
  state: AutomationState;
  anchors: ReturnType<typeof anchorsOf>;
}

/**
 * Payment reminders: when each reminder goes, on which channel, with what. Saved as an Invoice overdue automation, so a paid
 * invoice stops the schedule, consent and opt-outs are kept, and calls wait for the calling hours.
 */
@Component({
  selector: 'ar-dunning-schedule',
  imports: [
    FormsModule,
    RouterLink,
    ArTopbar,
    ArButton,
    ArCard,
    ArBanner,
    ArChip,
    ArDialog,
    CollectionCalendarDialog,
    BankStatementDialog,
    CollectionScheduleDialog,
    ArContactPicker,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Payment reminders"
      subtitle="Chase unpaid invoices on WhatsApp, email, SMS and by phone"
      help="Each reminder goes a set number of days before or after the due date. Nobody is contacted about an invoice that has been paid."
    >
      <a ar-button variant="ghost" routerLink="/automations">All automations</a>
      @if (canManage()) {
        <button ar-button variant="ghost" (click)="calendarOpen.set(true)">
          Collection calendar
        </button>
        <button ar-button variant="ghost" (click)="bankOpen.set(true)">Match bank statement</button>
      }
      <button
        ar-button
        variant="primary"
        [disabled]="busy() || !!locked() || !canSave()"
        (click)="save()"
      >
        Save schedule
      </button>
    </ar-topbar>

    <div class="ds ar-scroll">
      @if (notice(); as n) {
        <ar-banner [tone]="n.tone">{{ n.text }}</ar-banner>
      }
      @if (locked(); as why) {
        <ar-banner tone="warn">
          The existing "{{ scheduleName() }}" automation was edited in the automation builder ({{
            why
          }}). This screen won't overwrite it. Change it in the builder, or delete it to start a new
          schedule here.
        </ar-banner>
      }
      @if (!canSave()) {
        <ar-banner tone="warn">
          Your role can look at these schedules but not change them. Ask an administrator for the
          Automations permissions (create, update, delete, switch on).
        </ar-banner>
      }
      @if (!channel()) {
        <ar-banner tone="warn">
          Connect a WhatsApp number first: reminders are sent from it and it owns the automation.
        </ar-banner>
      }

      <ar-card heading="Schedules">
        <p class="ds-note">
          Each schedule is its own set of reminders. The standard schedule starts for every overdue
          invoice. Make more for customers you handle differently (key accounts, slow payers): a
          schedule that starts only for assigned customers reminds only the customers and invoices
          you give it, and nobody else.
        </p>
        <div class="ds-head ds-fields">
          <label>
            Schedule
            <select
              [ngModel]="selectedId()"
              (ngModelChange)="openSchedule($event)"
              [disabled]="busy()"
            >
              @for (sc of schedules(); track sc.id) {
                <option [value]="sc.id">
                  {{ sc.name }}{{ sc.assignedOnly ? ' (assigned only)' : ''
                  }}{{ sc.active ? '' : ' (off)' }}
                </option>
              }
              @if (selectedId() === NEW) {
                <option [value]="NEW">New schedule (not saved)</option>
              }
            </select>
          </label>
          @if (canCreate()) {
            <label>
              Start a new schedule from
              <select #from [disabled]="busy()" (change)="startNew(from.value); from.value = ''">
                <option value="">Choose…</option>
                <option value="blank">A blank schedule</option>
                @for (p of presets; track p.key) {
                  <option [value]="p.key">{{ p.label }}: {{ p.description }}</option>
                }
                <option value="copy">A copy of this schedule</option>
              </select>
            </label>
          }
          @if (loaded() && canDelete()) {
            <button ar-button variant="ghost" [disabled]="busy()" (click)="removeSchedule()">
              Delete this schedule
            </button>
          }
        </div>
        <div class="ds-head ds-fields">
          <label>
            Name
            <input
              type="text"
              maxlength="100"
              [ngModel]="scheduleName()"
              (ngModelChange)="scheduleName.set($event)"
            />
          </label>
          <label>
            Starts for
            <select
              [ngModel]="assignedOnly() ? 'assigned' : 'all'"
              (ngModelChange)="assignedOnly.set($event === 'assigned')"
            >
              <option value="all">Every overdue invoice (a standard schedule)</option>
              <option value="assigned">Only customers and invoices assigned to it</option>
            </select>
          </label>
        </div>
        @if (nameProblem(); as np) {
          @if (touched()) {
            <p class="ds-note" role="alert">{{ np }}</p>
          }
        }
        @if (everyoneConflict().length) {
          <ar-banner tone="warn">
            Another schedule that starts for everyone is on ({{ everyoneConflict().join(', ') }}).
            If this one starts for everyone too, customers get both sets of reminders. Switch the
            other one off, or make this one start only for assigned customers.
          </ar-banner>
        }
      </ar-card>

      <ar-card heading="Status">
        <p class="ds-line">
          @if (!loaded()) {
            Not saved yet. Nothing is sent until you save and switch it on.
          } @else if (loaded()!.state === AS.Active) {
            <strong>On.</strong> Checked every hour. Each overdue invoice starts the schedule once,
            on the day it reaches the first reminder's day.
          } @else {
            <strong>Off.</strong> Saved, but no reminders are being sent.
          }
        </p>
        @if (loaded(); as l) {
          <button ar-button [disabled]="busy() || !!locked() || !canActivate()" (click)="toggle(l)">
            {{ l.state === AS.Active ? 'Switch off' : 'Switch on' }}
          </button>
        }
      </ar-card>

      @if (loaded()) {
        <ar-card heading="Who follows this schedule">
          <p class="ds-note">
            Pick a customer to put on this schedule: their overdue invoices follow it instead of the
            standard one. An invoice can also be given a schedule from the overdue list below. A
            reminder journey that has already started carries on as it is.
          </p>
          @if (canManage()) {
            <ar-contact-picker (picked)="assignCustomer($event)" />
          }
          @if (assignments().length) {
            <table class="ds-table">
              <tbody>
                @for (a of assignments(); track a.id) {
                  <tr>
                    <td translate="no">{{ a.label }}</td>
                    <td>
                      @if (canManage()) {
                        <button
                          ar-button
                          variant="ghost"
                          [disabled]="busy()"
                          (click)="unassign(a.id)"
                        >
                          Remove
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <p class="ds-note">Nobody is assigned to this schedule.</p>
          }
        </ar-card>
      }

      <ar-card heading="Reminders">
        <p class="ds-note">
          A customer who cannot receive a reminder on one channel (no WhatsApp number, no consent,
          no email address) is skipped on that channel and still gets the others.
        </p>
        @for (r of rows(); track r.key; let i = $index) {
          <div class="ds-row">
            <div class="ds-head">
              <label>
                Days
                <input
                  type="number"
                  min="0"
                  [max]="side(r) === 'before' ? maxBefore : 365"
                  [ngModel]="absDays(r)"
                  (ngModelChange)="setDays(r.key, +$event)"
                  [disabled]="!!locked()"
                />
              </label>
              <select
                [ngModel]="side(r)"
                (ngModelChange)="setSide(r.key, $event)"
                [disabled]="!!locked()"
                aria-label="Before or after the due date"
              >
                <option value="after">after the due date</option>
                <option value="before">before the due date</option>
              </select>
              <span class="ds-after">by</span>
              <select
                aria-label="Reminder channel"
                [ngModel]="r.channel"
                (ngModelChange)="setChannel(r.key, $event)"
                [disabled]="!!locked()"
              >
                @for (c of channels; track c) {
                  <option [value]="c">{{ label[c] }}</option>
                }
              </select>
              <button ar-button variant="ghost" [disabled]="!!locked()" (click)="remove(r.key)">
                Remove
              </button>
            </div>

            @switch (r.channel) {
              @case ('whatsapp') {
                <label>
                  Approved template
                  <select
                    [ngModel]="r.templateId"
                    (ngModelChange)="setTemplate(r.key, $event)"
                    [disabled]="!!locked()"
                  >
                    <option value="">Choose…</option>
                    @for (t of waTemplates(); track t.id) {
                      <option [value]="t.id">{{ t.name }}</option>
                    }
                  </select>
                </label>
                @for (p of r.params; track $index; let k = $index) {
                  <label>
                    Variable {{ k + 1 }} is
                    <select
                      [ngModel]="p"
                      (ngModelChange)="setParam(r.key, 'params', k, $event)"
                      [disabled]="!!locked()"
                    >
                      @for (f of fields; track f.value) {
                        <option [value]="f.value">{{ f.label }}</option>
                      }
                    </select>
                  </label>
                }
                <small>
                  If the template has quick-reply buttons, they are recorded in order: the first as
                  "I've paid", the second as "I dispute this invoice", the third as "Send me the
                  bank details".
                </small>
              }
              @case ('email') {
                <label>
                  Subject
                  <input
                    [ngModel]="r.subject"
                    (ngModelChange)="patch(r.key, { subject: $event })"
                    [disabled]="!!locked()"
                  />
                </label>
                <label>
                  Message
                  <textarea
                    rows="5"
                    [ngModel]="r.body"
                    (ngModelChange)="patch(r.key, { body: $event })"
                    [disabled]="!!locked()"
                  ></textarea>
                </label>
                <small>
                  You can use {{ '{contact.name}' }}, {{ '{due.number}' }}, {{ '{due.amount}' }},
                  {{ '{due.date}' }} and {{ '{due.days}' }}.
                </small>
              }
              @case ('sms') {
                <label>
                  SMS template (approved under DLT)
                  <select
                    [ngModel]="r.smsTemplateId"
                    (ngModelChange)="setSmsTemplate(r.key, $event)"
                    [disabled]="!!locked()"
                  >
                    <option value="">Choose…</option>
                    @for (t of smsTemplates(); track t.id) {
                      <option [value]="t.id">{{ t.name }}</option>
                    }
                  </select>
                </label>
                @for (p of r.smsParams; track $index; let k = $index) {
                  <label>
                    Variable {{ k + 1 }} is
                    <select
                      [ngModel]="p"
                      (ngModelChange)="setParam(r.key, 'smsParams', k, $event)"
                      [disabled]="!!locked()"
                    >
                      @for (f of fields; track f.value) {
                        <option [value]="f.value">{{ f.label }}</option>
                      }
                    </select>
                  </label>
                }
              }
              @case ('call') {
                <label>
                  Call on
                  <select
                    [ngModel]="r.line"
                    (ngModelChange)="patch(r.key, { line: $event })"
                    [disabled]="!!locked()"
                  >
                    <option value="phone">The Exotel phone line</option>
                    <option value="sip">The SIP line</option>
                    <option value="whatsapp">
                      WhatsApp calling (needs the customer's permission)
                    </option>
                  </select>
                </label>
                <label>
                  What the call is about
                  <textarea
                    rows="3"
                    maxlength="500"
                    [ngModel]="r.purpose"
                    (ngModelChange)="patch(r.key, { purpose: $event })"
                    [disabled]="!!locked()"
                  ></textarea>
                </label>
                <small>
                  The voice agent is told the invoice number, amount due, due date and days overdue.
                  Calls only go out between 09:00 and 21:00; an unanswered call does not stop the
                  next reminder.
                </small>
              }
              @case ('task') {
                <label>
                  Task title
                  <input
                    maxlength="250"
                    [ngModel]="r.taskTitle"
                    (ngModelChange)="patch(r.key, { taskTitle: $event })"
                    [disabled]="!!locked()"
                  />
                </label>
                <label>
                  Notes
                  <textarea
                    rows="3"
                    [ngModel]="r.taskNotes"
                    (ngModelChange)="patch(r.key, { taskNotes: $event })"
                    [disabled]="!!locked()"
                  ></textarea>
                </label>
                <label>
                  Priority
                  <select
                    [ngModel]="r.taskPriority"
                    (ngModelChange)="patch(r.key, { taskPriority: $event })"
                    [disabled]="!!locked()"
                  >
                    @for (p of priorities; track p) {
                      <option [value]="p">{{ p }}</option>
                    }
                  </select>
                </label>
                <small>
                  The task goes to the customer's owner and is due in 24 hours. If the customer has
                  no owner, no task is created.
                </small>
                <small>
                  You can use {{ '{contact.name}' }}, {{ '{due.number}' }}, {{ '{due.amount}' }},
                  {{ '{due.date}' }} and {{ '{due.days}' }}.
                </small>
              }
            }
            <label>
              Who gets it
              <select
                [ngModel]="r.onlyTiers"
                (ngModelChange)="patch(r.key, { onlyTiers: $event })"
                [disabled]="!!locked()"
              >
                @for (t of tierChoices; track t.value) {
                  <option [value]="t.value">{{ t.label }}</option>
                }
              </select>
            </label>
            <label>
              Days off and holidays
              <select
                [ngModel]="r.skipClosedDays"
                (ngModelChange)="
                  patch(r.key, { skipClosedDays: $event === true || $event === 'true' })
                "
                [disabled]="!!locked()"
              >
                <option [ngValue]="false">Send on any day</option>
                <option [ngValue]="true">Wait for the next open day</option>
              </select>
            </label>
            @if (r.channel === 'call') {
              <label>
                Most calls a day (optional)
                <input
                  type="number"
                  min="1"
                  max="20"
                  [ngModel]="r.maxCallsPerDay"
                  (ngModelChange)="patch(r.key, { maxCallsPerDay: limit($event, 20) })"
                  [disabled]="!!locked()"
                />
              </label>
              <label>
                Minutes between calls (optional)
                <input
                  type="number"
                  min="1"
                  max="1440"
                  [ngModel]="r.minGapMinutes"
                  (ngModelChange)="patch(r.key, { minGapMinutes: limit($event, 1440) })"
                  [disabled]="!!locked()"
                />
              </label>
              <label>
                Most attempts (optional)
                <input
                  type="number"
                  min="1"
                  max="50"
                  [ngModel]="r.maxAttempts"
                  (ngModelChange)="patch(r.key, { maxAttempts: limit($event, 50) })"
                  [disabled]="!!locked()"
                />
              </label>
            }
            @if (i < rows().length - 1) {
              <hr />
            }
          </div>
        } @empty {
          <p>No reminders yet.</p>
        }
        <div class="ds-actions">
          <button ar-button [disabled]="!!locked()" (click)="add()">Add a reminder</button>
          @if (!rows().length) {
            <button ar-button variant="ghost" [disabled]="!!locked()" (click)="useStarter()">
              Start from a suggested schedule
            </button>
          }
        </div>
      </ar-card>

      <ar-card heading="Overdue invoices">
        <p class="ds-note">
          Record when a customer promises to pay. Reminders for that invoice wait until the day is
          over; if it is still unpaid then, the promise is broken and the reminders carry on.
        </p>
        <p class="ds-note">
          If a customer says they already paid, record that too: every reminder for the invoice
          waits while the payment is looked for, and carries on if it does not show up.
        </p>
        @if (overdue().length) {
          <table class="ds-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Amount due</th>
                <th>Days overdue</th>
                <th>Risk</th>
                <th>Schedule</th>
                <th>Promise</th>
                <th>Payment</th>
                <th>Customer issue</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (o of overdue(); track o.invoiceId) {
                <tr>
                  <td translate="no">{{ o.number }}</td>
                  <td translate="no">{{ o.customerName }}</td>
                  <td translate="no">{{ rupees(o.amountDueInPaise) }}</td>
                  <td>{{ o.daysOverdue }}</td>
                  <td [attr.title]="o.riskReason || null">
                    <ar-chip [tone]="tone(o.riskTier)">{{ riskLabel(o.riskTier) }}</ar-chip>
                  </td>
                  <td translate="no">{{ scheduleOf(o) }}</td>
                  <td>
                    @if (o.promise; as p) {
                      <ar-chip [tone]="p.status === 'Standing' ? 'good' : 'bad'">{{
                        p.status === 'Standing' ? 'Promised' : 'Broken'
                      }}</ar-chip>
                      <span translate="no">{{ dateOf(p.promisedDate) }}</span>
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    @if (o.claim; as c) {
                      <ar-chip
                        [tone]="c.foundInBank ? 'good' : c.status === 'Pending' ? 'amber' : 'bad'"
                        >{{
                          c.foundInBank
                            ? 'Found in bank'
                            : c.status === 'Pending'
                              ? 'Checking payment'
                              : 'Not received'
                        }}</ar-chip
                      >
                      <span translate="no">{{ dateOf(c.verifyUntil) }}</span>
                      @if (c.reference) {
                        <span translate="no"> · {{ c.reference }}</span>
                      }
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    @if (o.issue; as i) {
                      <ar-chip [tone]="i.holdsReminders ? 'bad' : 'amber'">{{
                        issueLabel(i.issue)
                      }}</ar-chip>
                      @if (i.note) {
                        <span translate="no">{{ i.note }}</span>
                      }
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    @if (canManage()) {
                      @if (o.claim; as c) {
                        <button
                          ar-button
                          variant="ghost"
                          [disabled]="busy()"
                          (click)="cancelClaim(c.id)"
                        >
                          Withdraw claim
                        </button>
                      }
                      <button ar-button variant="ghost" [disabled]="busy()" (click)="openClaim(o)">
                        Customer says paid
                      </button>
                      @if (o.issue; as i) {
                        <button
                          ar-button
                          variant="ghost"
                          [disabled]="busy()"
                          (click)="resolveIssue(i.id)"
                        >
                          Resolve issue
                        </button>
                      }
                      <button ar-button variant="ghost" [disabled]="busy()" (click)="openIssue(o)">
                        Raise issue
                      </button>
                      <button
                        ar-button
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="scheduling.set(o)"
                      >
                        Schedule
                      </button>
                      @if (o.promise; as p) {
                        <button
                          ar-button
                          variant="ghost"
                          [disabled]="busy()"
                          (click)="cancelPromise(p.id)"
                        >
                          Cancel promise
                        </button>
                      }
                      <button
                        ar-button
                        variant="ghost"
                        [disabled]="busy()"
                        (click)="openPromise(o)"
                      >
                        Record promise
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p>No overdue invoices.</p>
        }
      </ar-card>

      @if (promising(); as o) {
        <ar-dialog title="Record promise" (dismiss)="promising.set(null)">
          <p translate="no">
            {{ o.number }} · {{ o.customerName }} · {{ rupees(o.amountDueInPaise) }}
          </p>
          <label>
            Promised to pay by
            <input
              type="date"
              [min]="isoDay(0)"
              [max]="isoDay(90)"
              [ngModel]="promiseDate()"
              (ngModelChange)="promiseDate.set($event)"
            />
          </label>
          <label>
            Note
            <textarea
              rows="3"
              maxlength="500"
              [ngModel]="promiseNote()"
              (ngModelChange)="promiseNote.set($event)"
            ></textarea>
          </label>
          <div dialogActions>
            <button ar-button variant="ghost" (click)="promising.set(null)">Close</button>
            <button
              ar-button
              variant="primary"
              [disabled]="busy() || !promiseDate()"
              (click)="savePromise(o)"
            >
              Save promise
            </button>
          </div>
        </ar-dialog>
      }

      @if (calendarOpen()) {
        <ar-collection-calendar-dialog (closed)="calendarOpen.set(false)" />
      }
      @if (bankOpen()) {
        <ar-bank-statement-dialog (closed)="bankOpen.set(false)" (applied)="loadOverdue()" />
      }
      @if (scheduling(); as o) {
        <ar-collection-schedule-dialog
          [invoice]="o"
          (closed)="scheduling.set(null); $event && loadOverdue()"
        />
      }

      @if (raising(); as o) {
        <ar-dialog title="Raise an issue" (dismiss)="raising.set(null)">
          <p translate="no">
            {{ o.number }} · {{ o.customerName }} · {{ rupees(o.amountDueInPaise) }}
          </p>
          <label>
            What the customer raised
            <select [ngModel]="issueKind()" (ngModelChange)="issueKind.set($event)">
              <option value="Dispute">They dispute the invoice</option>
              <option value="WrongContact">This is the wrong contact</option>
              <option value="BankDetails">They want the bank details</option>
            </select>
          </label>
          <label>
            Note (optional)
            <textarea
              rows="3"
              maxlength="500"
              [ngModel]="issueNote()"
              (ngModelChange)="issueNote.set($event)"
            ></textarea>
          </label>
          <p>
            A dispute or a wrong contact stops every reminder for this invoice until you resolve it.
            Asking for bank details does not. Your team gets a task either way.
          </p>
          <div dialogActions>
            <button ar-button variant="ghost" (click)="raising.set(null)">Close</button>
            <button ar-button variant="primary" [disabled]="busy()" (click)="saveIssue(o)">
              Raise issue
            </button>
          </div>
        </ar-dialog>
      }

      @if (claiming(); as o) {
        <ar-dialog title="Customer says they paid" (dismiss)="claiming.set(null)">
          <p translate="no">
            {{ o.number }} · {{ o.customerName }} · {{ rupees(o.amountDueInPaise) }}
          </p>
          <label>
            Days to look for the payment
            <input
              type="number"
              min="1"
              max="14"
              step="1"
              [ngModel]="claimDays()"
              (ngModelChange)="claimDays.set($event)"
            />
          </label>
          <label>
            Paid on (optional)
            <input
              type="date"
              [max]="isoDay(0)"
              [ngModel]="claimPaidOn()"
              (ngModelChange)="claimPaidOn.set($event)"
            />
          </label>
          <label>
            Reference (UTR or cheque number)
            <input
              maxlength="100"
              [ngModel]="claimReference()"
              (ngModelChange)="claimReference.set($event)"
            />
          </label>
          <div dialogActions>
            <button ar-button variant="ghost" (click)="claiming.set(null)">Close</button>
            <button
              ar-button
              variant="primary"
              [disabled]="busy() || !validClaimDays()"
              (click)="saveClaim(o)"
            >
              Record payment claim
            </button>
          </div>
        </ar-dialog>
      }

      @if (problems().length && touched()) {
        <ar-banner tone="warn">
          <strong>Fix before saving:</strong>
          <ul>
            @for (p of problems(); track p) {
              <li>{{ p }}</li>
            }
          </ul>
        </ar-banner>
      }
    </div>
  `,
  styles: `
    @use 'breakpoints' as bp;
    .ds {
      display: grid;
      gap: var(--ar-space-4);
      padding: var(--ar-space-4);
      align-content: start;
    }
    .ds-row {
      display: grid;
      gap: var(--ar-space-2);
    }
    .ds-head {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: var(--ar-space-2);
    }
    .ds-head input {
      width: 5rem;
    }
    .ds-after {
      padding-bottom: var(--ar-space-1h);
    }
    .ds-note {
      margin: 0 0 var(--ar-space-2);
    }
    .ds-table {
      width: 100%;
      border-collapse: collapse;
    }
    .ds-table th,
    .ds-table td {
      padding: var(--ar-space-1h) var(--ar-space-2);
      text-align: left;
      border-bottom: 1px solid var(--ar-border, #e5e5e5);
    }
    .ds-actions {
      display: flex;
      gap: var(--ar-space-2);
      margin-top: var(--ar-space-2);
    }
    label {
      display: grid;
      gap: var(--ar-space-1);
    }
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
    }
    .ds {
      flex: 1;
      min-height: 0;
      grid-template-columns: minmax(0, 1fr);
      /* Each card keeps its full height; the page scrolls instead of squashing them. */
      grid-auto-rows: max-content;
      padding: clamp(10px, 2vw, 24px);
    }
    .ds > * {
      display: block;
      height: auto;
      min-width: 0;
    }
    .ds-note {
      line-height: 1.5;
      color: var(--ar-ink-500);
    }
    .ds select,
    .ds input:not([type='checkbox']):not([type='radio']),
    .ds textarea {
      box-sizing: border-box;
      max-width: 100%;
      min-height: 38px;
      padding: 6px 10px;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-control, 8px);
      background: var(--ar-white);
      color: inherit;
      font: inherit;
    }
    .ds label {
      min-width: 0;
      color: var(--ar-ink-900);
      font-weight: 600;
    }
    .ds select,
    .ds input,
    .ds textarea {
      font-weight: 400;
    }
    .ds-fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
      gap: 12px;
      margin-bottom: 12px;
    }
    .ds-fields select,
    .ds-head.ds-fields input {
      width: 100%;
    }
    .ds-fields button {
      justify-self: start;
    }
    .ds-row {
      padding: 14px;
      margin-bottom: 12px;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card, 12px);
    }
    .ds-actions {
      flex-wrap: wrap;
    }
    .ds-table {
      display: block;
      overflow-x: auto;
    }
    .ds-table td,
    .ds-table th {
      min-width: 110px;
    }
    @include bp.small {
      .ds-actions button,
      .ds-fields button {
        width: 100%;
        min-height: 44px;
        justify-content: center;
      }
    }
  `,
})
export class ArDunningSchedule {
  private readonly api = inject(AutomationService);
  private readonly promiseApi = inject(PaymentPromiseService);
  private readonly scheduleApi = inject(CollectionScheduleService);
  private readonly contactApi = inject(ContactService);
  private readonly confirm = inject(ConfirmService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.Collections.Manage', this.permissions);
  // Schedules are automations, so who may make, change, delete and switch them on is decided by the Automations permissions.
  protected readonly canCreate = grantedPolicy('AutoReach.Automations.Create', this.permissions);
  protected readonly canUpdate = grantedPolicy('AutoReach.Automations.Update', this.permissions);
  protected readonly canDelete = grantedPolicy('AutoReach.Automations.Delete', this.permissions);
  protected readonly canActivate = grantedPolicy(
    'AutoReach.Automations.Activate',
    this.permissions,
  );
  protected readonly presets = SCHEDULE_PRESETS;
  /** Whether this person can save what is on screen: a new schedule needs Create, a saved one Update. */
  protected readonly canSave = computed(() =>
    this.loaded() ? this.canUpdate() : this.canCreate(),
  );
  private readonly sms = inject(SmsChannelService);
  private readonly toasts = inject(ToastService);
  private readonly templateStore = inject(TemplateService);
  private readonly channelStore = inject(ChannelService);
  protected readonly channel = computed(() => this.channelStore.active());

  protected readonly AS = AutomationState;
  protected readonly NEW = 'new';
  protected readonly schedules = signal<ScheduleSummary[]>([]);
  protected readonly selectedId = signal<string>('new');
  protected readonly scheduleName = signal(DUNNING_AUTOMATION_NAME);
  protected readonly assignedOnly = signal(false);
  protected readonly assignments = signal<{ id: string; label: string }[]>([]);
  protected readonly nameProblem = computed(() =>
    scheduleNameProblem(this.scheduleName(), this.schedules(), this.loaded()?.id ?? null),
  );
  /** The other schedules that are on and start for everyone, when this one would start for everyone too. */
  protected readonly everyoneConflict = computed(() =>
    this.assignedOnly()
      ? []
      : otherEveryoneSchedules(this.schedules(), this.loaded()?.id ?? null).map((x) => x.name),
  );
  protected readonly label = CHANNEL_LABEL;
  protected readonly channels: DunningChannel[] = ['whatsapp', 'email', 'sms', 'call', 'task'];
  protected readonly priorities = ['Low', 'Normal', 'High', 'Urgent'] as const;
  protected readonly maxBefore = DUE_MAX_DAYS_BEFORE;
  protected readonly fields = DUNNING_FIELDS;
  protected readonly tierChoices = TIER_CHOICES;

  protected readonly rows = signal<DunningRow[]>([]);
  protected readonly loaded = signal<Loaded | null>(null);
  protected readonly locked = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly touched = signal(false);
  protected readonly notice = signal<{ tone: 'good' | 'warn' | 'bad'; text: string } | null>(null);
  protected readonly smsTemplates = signal<
    { id: string; name: string; variables: number; approved: boolean }[]
  >([]);

  protected readonly waTemplates = computed(() =>
    this.templateStore
      .templates()
      .filter((t) => t.status === 'approved')
      .map((t) => ({ id: t.id, name: t.name, variables: t.variableCount, approved: true })),
  );

  private readonly catalog = computed<DunningCatalog>(() => ({
    whatsapp: new Map(this.waTemplates().map((t) => [t.id, t])),
    sms: new Map(this.smsTemplates().map((t) => [t.id, t])),
  }));

  protected readonly problems = computed(() => dunningProblems(this.rows(), this.catalog()));

  protected readonly overdue = signal<OverdueInvoiceDto[]>([]);
  protected readonly promising = signal<OverdueInvoiceDto | null>(null);
  protected readonly promiseDate = signal('');
  protected readonly promiseNote = signal('');
  protected readonly calendarOpen = signal(false);
  protected readonly bankOpen = signal(false);
  protected readonly scheduling = signal<OverdueInvoiceDto | null>(null);
  protected readonly tone = riskTone;
  protected readonly scheduleOf = scheduleLabel;
  protected readonly raising = signal<OverdueInvoiceDto | null>(null);
  protected readonly issueKind = signal<PaymentIssueKind>('Dispute');
  protected readonly issueNote = signal('');
  protected readonly claiming = signal<OverdueInvoiceDto | null>(null);
  protected readonly claimDays = signal<number | string>(3);
  protected readonly claimPaidOn = signal('');
  protected readonly claimReference = signal('');
  protected readonly validClaimDays = computed(() => {
    const n = Number(this.claimDays());
    return Number.isInteger(n) && n >= 1 && n <= 14;
  });

  constructor() {
    void this.load();
    void this.loadSms();
    void this.loadOverdue();
  }

  // ---- before / after the due date ----------------------------------

  protected side(r: DunningRow): 'before' | 'after' {
    return r.days < 0 ? 'before' : 'after';
  }

  protected absDays(r: DunningRow): number {
    return Math.abs(r.days);
  }

  protected setDays(key: string, n: number): void {
    const row = this.rows().find((r) => r.key === key);
    if (row) this.patch(key, { days: row.days < 0 ? -Math.abs(n) : Math.abs(n) });
  }

  protected setSide(key: string, side: 'before' | 'after'): void {
    const row = this.rows().find((r) => r.key === key);
    if (row)
      this.patch(key, { days: side === 'before' ? -Math.abs(row.days) : Math.abs(row.days) });
  }

  // ---- overdue invoices and promises to pay -------------------------

  protected riskLabel(tier: string): string {
    return tier === 'high' ? 'High' : tier === 'medium' ? 'Medium' : 'Low';
  }

  protected async loadOverdue(): Promise<void> {
    try {
      this.overdue.set((await firstValueFrom(this.promiseApi.getOverdue())).items ?? []);
    } catch {
      // No permission or no invoices: the card says there are none.
    }
  }

  protected rupees(paise: number): string {
    if (!Number.isFinite(paise)) return '–';
    return '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  protected dateOf(iso: string): string {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  /** Today plus `ahead` days as yyyy-mm-dd, for the date box's limits. */
  protected isoDay(ahead: number): string {
    const d = new Date();
    d.setDate(d.getDate() + ahead);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  protected openPromise(o: OverdueInvoiceDto): void {
    this.promiseDate.set(this.isoDay(7));
    this.promiseNote.set('');
    this.promising.set(o);
  }

  protected async savePromise(o: OverdueInvoiceDto): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.promiseApi.record({
          kind: o.kind,
          invoiceId: o.invoiceId,
          promisedDate: this.promiseDate(),
          note: this.promiseNote().trim() || null,
        }),
      );
      this.promising.set(null);
      this.toasts.success('Promise recorded.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The promise could not be saved.') });
    } finally {
      this.busy.set(false);
    }
  }

  protected async cancelPromise(id: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.promiseApi.cancel(id));
      this.toasts.success('Promise cancelled.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({
        tone: 'bad',
        text: readApiError(e, 'The promise could not be cancelled.'),
      });
    } finally {
      this.busy.set(false);
    }
  }

  protected issueLabel(issue: PaymentIssueKind): string {
    return issue === 'Dispute'
      ? 'Disputed'
      : issue === 'WrongContact'
        ? 'Wrong contact'
        : 'Wants bank details';
  }

  protected openIssue(o: OverdueInvoiceDto): void {
    this.issueKind.set('Dispute');
    this.issueNote.set('');
    this.raising.set(o);
  }

  protected async saveIssue(o: OverdueInvoiceDto): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.promiseApi.raiseIssue({
          kind: o.kind,
          invoiceId: o.invoiceId,
          issue: this.issueKind(),
          note: this.issueNote().trim() || null,
        }),
      );
      this.raising.set(null);
      this.toasts.success('Issue recorded.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The issue could not be saved.') });
    } finally {
      this.busy.set(false);
    }
  }

  protected async resolveIssue(id: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.promiseApi.resolveIssue(id));
      this.toasts.success('Issue resolved. Reminders carry on.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The issue could not be resolved.') });
    } finally {
      this.busy.set(false);
    }
  }

  protected openClaim(o: OverdueInvoiceDto): void {
    this.claimDays.set(3);
    this.claimPaidOn.set('');
    this.claimReference.set('');
    this.claiming.set(o);
  }

  protected async saveClaim(o: OverdueInvoiceDto): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.promiseApi.recordClaim({
          kind: o.kind,
          invoiceId: o.invoiceId,
          verifyDays: Number(this.claimDays()),
          paidOn: this.claimPaidOn() || null,
          reference: this.claimReference().trim() || null,
        }),
      );
      this.claiming.set(null);
      this.toasts.success('Payment claim recorded.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({
        tone: 'bad',
        text: readApiError(e, 'The payment claim could not be saved.'),
      });
    } finally {
      this.busy.set(false);
    }
  }

  protected async cancelClaim(id: string): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.promiseApi.cancelClaim(id));
      this.toasts.success('Payment claim withdrawn.');
      await this.loadOverdue();
    } catch (e) {
      this.notice.set({
        tone: 'bad',
        text: readApiError(e, 'The payment claim could not be withdrawn.'),
      });
    } finally {
      this.busy.set(false);
    }
  }

  private async loadSms(): Promise<void> {
    try {
      const list = await firstValueFrom(this.sms.getTemplates(), { defaultValue: [] });
      this.smsTemplates.set(
        list.map((t) => ({
          id: t.id,
          name: t.name,
          variables: (t.variableNames ?? []).length,
          approved: t.status === SmsTemplateStatus.Approved,
        })),
      );
    } catch {
      // No SMS account yet: the SMS choice stays empty.
    }
  }

  private async load(): Promise<void> {
    try {
      const page = await firstValueFrom(
        this.api.getList({
          skipCount: 0,
          maxResultCount: 100,
          trigger: AutomationTriggerKind.InvoiceOverdue,
        }),
      );
      const list: ScheduleSummary[] = (page.items ?? []).map((a) => ({
        id: a.id!,
        name: a.name ?? '',
        active: a.state === AutomationState.Active,
        assignedOnly: readAssignedOnly(a.triggerConfigJson),
      }));
      this.schedules.set(list);
      const first = list.find((x) => x.name === DUNNING_AUTOMATION_NAME) ?? list[0];
      if (first) await this.openSchedule(first.id);
      else this.selectedId.set(this.NEW);
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The schedule could not be loaded.') });
    }
  }

  /** Shows one saved schedule: its reminders, who it starts for, and who is assigned to it. */
  protected async openSchedule(id: string): Promise<void> {
    if (id === this.NEW) return;
    this.busy.set(true);
    this.notice.set(null);
    try {
      const dto = await firstValueFrom(this.api.get(id));
      const days = (JSON.parse(dto.triggerConfigJson || '{}') as { days?: number }).days ?? 0;
      const parsed = nodesToRows(dto.nodes ?? [], days);
      this.selectedId.set(id);
      this.scheduleName.set(dto.name ?? '');
      this.assignedOnly.set(readAssignedOnly(dto.triggerConfigJson));
      this.loaded.set({
        id: dto.id!,
        state: dto.state ?? AutomationState.Draft,
        anchors: anchorsOf(dto.nodes ?? []),
      });
      this.locked.set(parsed.representable ? null : parsed.reason);
      this.rows.set(parsed.representable ? parsed.rows : []);
      this.touched.set(false);
      await this.loadAssignments(id);
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The schedule could not be loaded.') });
    } finally {
      this.busy.set(false);
    }
  }

  /**
   * A new schedule: empty, a copy of the one on screen, or one of the starting points. It starts only for assigned customers, so it cannot
   * remind everyone twice.
   */
  protected startNew(mode: string): void {
    if (!mode) return;
    const copy = mode === 'copy';
    const preset = this.presets.find((p) => p.key === mode);
    this.loaded.set(null);
    this.locked.set(null);
    this.selectedId.set(this.NEW);
    this.assignments.set([]);
    this.assignedOnly.set(true);
    this.touched.set(false);
    this.notice.set(null);
    this.scheduleName.set(
      copy ? this.copyName(this.scheduleName()) : preset ? this.freeName(preset.name) : '',
    );
    this.rows.set(
      copy
        ? this.rows().map((r) => ({ ...r, key: newRow().key }))
        : preset
          ? this.withTemplates(preset.rows())
          : [],
    );
  }

  /** Puts the workspace's approved reminder template on a starting point's WhatsApp steps, when there is one. */
  private withTemplates(rows: DunningRow[]): DunningRow[] {
    const t = pickReminderTemplate(this.waTemplates());
    return t
      ? rows.map((r) =>
          r.channel === 'whatsapp' ? { ...r, templateId: t.id, params: t.params } : r,
        )
      : rows;
  }

  private freeName(base: string): string {
    const taken = new Set(this.schedules().map((s) => s.name.trim().toLowerCase()));
    let n = base;
    for (let i = 2; taken.has(n.toLowerCase()); i++) n = `${base} ${i}`;
    return n;
  }

  private copyName(from: string): string {
    const taken = new Set(this.schedules().map((s) => s.name.trim().toLowerCase()));
    let n = `${from} (copy)`;
    for (let i = 2; taken.has(n.toLowerCase()); i++) n = `${from} (copy ${i})`;
    return n;
  }

  protected async removeSchedule(): Promise<void> {
    const l = this.loaded();
    if (!l) return;
    const ok = await this.confirm.confirm({
      title: 'Delete this schedule?',
      message: `"${this.scheduleName()}" stops reminding anyone and customers assigned to it go back to the standard schedule. Reminders already sent stay sent.`,
      confirmText: 'Delete schedule',
      tone: 'danger',
    });
    if (!ok) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.delete(l.id));
      this.schedules.update((list) => list.filter((x) => x.id !== l.id));
      this.loaded.set(null);
      this.toasts.success('Schedule deleted.');
      const next = this.schedules()[0];
      if (next) await this.openSchedule(next.id);
      else {
        this.rows.set([]);
        this.scheduleName.set(DUNNING_AUTOMATION_NAME);
        this.assignedOnly.set(false);
        this.selectedId.set(this.NEW);
      }
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The schedule could not be deleted.') });
    } finally {
      this.busy.set(false);
    }
  }

  // ---- who follows this schedule -------------------------------------

  private async loadAssignments(automationId: string): Promise<void> {
    try {
      const all = (await firstValueFrom(this.scheduleApi.getAssignments())).items ?? [];
      const mine = all.filter((a) => a.automationId === automationId);
      this.assignments.set(await Promise.all(mine.map((a) => this.describeAssignment(a))));
    } catch {
      this.assignments.set([]);
    }
  }

  private async describeAssignment(
    a: ScheduleAssignmentDto,
  ): Promise<{ id: string; label: string }> {
    if (a.scope === 'customer' && a.customerId) {
      try {
        const c = await firstValueFrom(this.contactApi.get(a.customerId));
        return {
          id: a.id,
          label: `${c.displayName ?? c.companyName ?? 'Customer'}${c.companyName && c.displayName ? ' · ' + c.companyName : ''}`,
        };
      } catch {
        return { id: a.id, label: 'A customer' };
      }
    }
    return { id: a.id, label: 'One invoice' };
  }

  protected async assignCustomer(c: PickerOption | null): Promise<void> {
    const l = this.loaded();
    if (!c || !l) return;
    this.busy.set(true);
    try {
      await firstValueFrom(
        this.scheduleApi.assign({ scope: 'customer', customerId: c.id, automationId: l.id }),
      );
      this.toasts.success(`${c.label} follows this schedule now.`);
      await this.loadAssignments(l.id);
    } catch (e) {
      this.notice.set({
        tone: 'bad',
        text: readApiError(e, 'The customer could not be assigned.'),
      });
    } finally {
      this.busy.set(false);
    }
  }

  protected async unassign(id: string): Promise<void> {
    const l = this.loaded();
    if (!l) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.scheduleApi.clear(id));
      await this.loadAssignments(l.id);
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'It could not be removed.') });
    } finally {
      this.busy.set(false);
    }
  }

  /** An optional whole number from 1 to `max`; an empty or invalid box means no limit. */
  protected limit(value: unknown, max: number): number | null {
    const n = Math.floor(Number(value));
    return value === null || value === '' || !Number.isFinite(n) || n < 1 ? null : Math.min(n, max);
  }

  protected patch(key: string, change: Partial<DunningRow>): void {
    this.rows.update((list) => list.map((r) => (r.key === key ? { ...r, ...change } : r)));
  }

  protected setChannel(key: string, channel: DunningChannel): void {
    this.patch(key, { channel });
  }

  protected setTemplate(key: string, id: string): void {
    const count = this.catalog().whatsapp.get(id)?.variables ?? 0;
    const row = this.rows().find((r) => r.key === key);
    this.patch(key, { templateId: id, params: fitParams(row?.params ?? [], count) });
  }

  protected setSmsTemplate(key: string, id: string): void {
    const count = this.catalog().sms.get(id)?.variables ?? 0;
    const row = this.rows().find((r) => r.key === key);
    this.patch(key, { smsTemplateId: id, smsParams: fitParams(row?.smsParams ?? [], count) });
  }

  protected setParam(
    key: string,
    field: 'params' | 'smsParams',
    index: number,
    value: string,
  ): void {
    const row = this.rows().find((r) => r.key === key);
    if (!row) return;
    this.patch(key, { [field]: row[field].map((p, i) => (i === index ? value : p)) });
  }

  protected add(): void {
    const last = sortRows(this.rows()).at(-1);
    this.rows.update((list) => [...list, newRow('whatsapp', last ? last.days + 7 : 3)]);
  }

  protected remove(key: string): void {
    this.rows.update((list) => list.filter((r) => r.key !== key));
  }

  protected useStarter(): void {
    this.rows.set(starterRows());
  }

  protected async save(): Promise<void> {
    this.touched.set(true);
    this.notice.set(null);
    const channel = this.channel();
    if (!channel) return;
    const nameProblem = this.nameProblem();
    if (nameProblem) {
      this.notice.set({ tone: 'warn', text: nameProblem });
      return;
    }
    if (this.problems().length) {
      this.notice.set({ tone: 'warn', text: 'Fix the points below, then save.' });
      return;
    }

    this.busy.set(true);
    try {
      const existing = this.loaded();
      const input = {
        name: this.scheduleName().trim(),
        channelId: existing ? undefined : channel.id,
        trigger: AutomationTriggerKind.InvoiceOverdue,
        triggerConfigJson: scheduleConfigJson(triggerDays(this.rows()), this.assignedOnly()),
        nodes: rowsToNodes(this.rows(), this.catalog(), existing?.anchors ?? {}),
      };
      if (existing) {
        const current = await firstValueFrom(this.api.get(existing.id));
        const saved = await firstValueFrom(
          this.api.update(existing.id, { ...input, channelId: current.channelId ?? channel.id }),
        );
        this.loaded.set({
          id: saved.id!,
          state: saved.state ?? existing.state,
          anchors: anchorsOf(saved.nodes ?? []),
        });
      } else {
        const saved = await firstValueFrom(this.api.create({ ...input, channelId: channel.id }));
        this.loaded.set({
          id: saved.id!,
          state: saved.state ?? AutomationState.Draft,
          anchors: anchorsOf(saved.nodes ?? []),
        });
      }
      const now = this.loaded()!;
      this.selectedId.set(now.id);
      const summary: ScheduleSummary = {
        id: now.id,
        name: this.scheduleName().trim(),
        active: now.state === AutomationState.Active,
        assignedOnly: this.assignedOnly(),
      };
      this.schedules.update((list) =>
        list.some((x) => x.id === now.id)
          ? list.map((x) => (x.id === now.id ? summary : x))
          : [...list, summary],
      );
      this.touched.set(false);
      this.notice.set({
        tone: 'good',
        text:
          this.loaded()!.state === AutomationState.Active
            ? 'Saved. The new schedule applies to invoices that have not started it yet.'
            : 'Saved. Switch it on to start sending reminders.',
      });
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The schedule could not be saved.') });
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggle(l: Loaded): Promise<void> {
    this.busy.set(true);
    try {
      const done =
        l.state === AutomationState.Active
          ? await firstValueFrom(this.api.pause(l.id))
          : await firstValueFrom(this.api.activate(l.id));
      this.loaded.set({ ...l, state: done.state ?? l.state });
      this.schedules.update((list) =>
        list.map((x) =>
          x.id === l.id ? { ...x, active: (done.state ?? l.state) === AutomationState.Active } : x,
        ),
      );
      this.toasts.success(
        done.state === AutomationState.Active
          ? `"${this.scheduleName()}" is on.`
          : `"${this.scheduleName()}" is off.`,
      );
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'It could not be changed.') });
    } finally {
      this.busy.set(false);
    }
  }
}
