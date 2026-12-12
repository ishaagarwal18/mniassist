import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AutomationService } from '@autoreach/api/automation';
import { AutomationTriggerKind } from '@autoreach/api/messaging';
import { AutomationState } from '@autoreach/api/messaging/automation-state.enum';
import { SmsChannelService, SmsTemplateStatus } from '@autoreach/api/sms/sms-channel.service';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { TemplateService } from '@autoreach/core/services/template.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { anchorsOf } from '@autoreach/core/models/automation-graph';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArBanner, ArButton, ArCard } from '@autoreach/ui';
import {
  CHANNEL_LABEL,
  DUNNING_AUTOMATION_NAME,
  DUNNING_FIELDS,
  DunningCatalog,
  DunningChannel,
  DunningRow,
  dunningProblems,
  fitParams,
  newRow,
  nodesToRows,
  rowsToNodes,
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
  imports: [FormsModule, RouterLink, ArTopbar, ArButton, ArCard, ArBanner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Payment reminders"
      subtitle="Chase unpaid invoices on WhatsApp, email, SMS and by phone"
      help="Each reminder goes a set number of days after the due date. Nobody is contacted about an invoice that has been paid."
    >
      <a ar-button variant="ghost" routerLink="/automations">All automations</a>
      <button ar-button variant="primary" [disabled]="busy() || !!locked()" (click)="save()">
        Save schedule
      </button>
    </ar-topbar>

    <div class="ds ar-scroll">
      @if (notice(); as n) {
        <ar-banner [tone]="n.tone">{{ n.text }}</ar-banner>
      }
      @if (locked(); as why) {
        <ar-banner tone="warn">
          The existing "{{ name }}" automation was edited in the automation builder ({{ why }}).
          This screen won't overwrite it. Change it in the builder, or delete it to start a new
          schedule here.
        </ar-banner>
      }
      @if (!channel()) {
        <ar-banner tone="warn">
          Connect a WhatsApp number first: reminders are sent from it and it owns the automation.
        </ar-banner>
      }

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
          <button ar-button [disabled]="busy() || !!locked()" (click)="toggle(l)">
            {{ l.state === AS.Active ? 'Switch off' : 'Switch on' }}
          </button>
        }
      </ar-card>

      <ar-card heading="Reminders">
        @for (r of rows(); track r.key; let i = $index) {
          <div class="ds-row">
            <div class="ds-head">
              <label>
                Day
                <input
                  type="number"
                  min="0"
                  max="365"
                  [ngModel]="r.days"
                  (ngModelChange)="patch(r.key, { days: +$event })"
                  [disabled]="!!locked()"
                />
              </label>
              <span class="ds-after">days after the due date, by</span>
              <select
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
                    {{ '{{' + (k + 1) + '}}' }} is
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
    .ds {
      display: grid;
      gap: 16px;
      padding: 16px;
      align-content: start;
    }
    .ds-row {
      display: grid;
      gap: 8px;
    }
    .ds-head {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: 8px;
    }
    .ds-head input {
      width: 5rem;
    }
    .ds-after {
      padding-bottom: 6px;
    }
    .ds-actions {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
    label {
      display: grid;
      gap: 4px;
    }
  `,
})
export class ArDunningSchedule {
  private readonly api = inject(AutomationService);
  private readonly sms = inject(SmsChannelService);
  private readonly toasts = inject(ToastService);
  private readonly templateStore = inject(TemplateService);
  private readonly channelStore = inject(ChannelService);
  protected readonly channel = computed(() => this.channelStore.active());

  protected readonly AS = AutomationState;
  protected readonly name = DUNNING_AUTOMATION_NAME;
  protected readonly label = CHANNEL_LABEL;
  protected readonly channels: DunningChannel[] = ['whatsapp', 'email', 'sms', 'call'];
  protected readonly fields = DUNNING_FIELDS;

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

  constructor() {
    void this.load();
    void this.loadSms();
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
      const found = (page.items ?? []).find((a) => a.name === DUNNING_AUTOMATION_NAME);
      if (!found) return;
      const dto = await firstValueFrom(this.api.get(found.id!));
      const days = (JSON.parse(dto.triggerConfigJson || '{}') as { days?: number }).days ?? 0;
      const parsed = nodesToRows(dto.nodes ?? [], days);
      this.loaded.set({
        id: dto.id!,
        state: dto.state ?? AutomationState.Draft,
        anchors: anchorsOf(dto.nodes ?? []),
      });
      if (parsed.representable) this.rows.set(parsed.rows);
      else this.locked.set(parsed.reason);
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'The schedule could not be loaded.') });
    }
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
    if (this.problems().length) {
      this.notice.set({ tone: 'warn', text: 'Fix the points below, then save.' });
      return;
    }

    this.busy.set(true);
    try {
      const existing = this.loaded();
      const input = {
        name: DUNNING_AUTOMATION_NAME,
        channelId: existing ? undefined : channel.id,
        trigger: AutomationTriggerKind.InvoiceOverdue,
        triggerConfigJson: JSON.stringify({ days: triggerDays(this.rows()) }),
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
      this.toasts.success(
        done.state === AutomationState.Active
          ? 'Payment reminders are on.'
          : 'Payment reminders are off.',
      );
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'It could not be changed.') });
    } finally {
      this.busy.set(false);
    }
  }
}
