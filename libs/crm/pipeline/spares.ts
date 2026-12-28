import { readApiError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { grantedPolicy } from '@autoreach/core/auth/permission';
import { inr } from '@autoreach/core/util/format';
import { ArTopbar } from '@autoreach/layout/topbar';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { TemplateStatus } from '@autoreach/api/messaging/template-status.enum';
import {
  ConsumableRuleDto,
  SparesReminderSettingsDto,
  SaveConsumableRuleInput,
  SpareReorderDto,
  SparesService,
} from '@autoreach/api/pipeline/spares.service';
import { ArButton, ArChip, ArDialog, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import type { ChipTone } from '@autoreach/ui/chip';
import { ArSlot } from '@autoreach/ui/slot';
import { CRM_SLOT } from '../crm.slot';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';

const EMPTY_RULE: SaveConsumableRuleInput = {
  assetLabel: '',
  partNumber: '',
  description: '',
  quantityPerMachine: 1,
  intervalDays: 365,
  leadDays: 30,
  isActive: true,
};

/**
 * M4: spares and consumables coming due on customers' machines. Rules say what each machine model uses up and how often; a daily
 * scan puts each due part here, and one click quotes a customer's due parts together, priced from their price list.
 */
@Component({
  selector: 'ar-spares',
  imports: [ArTopbar, ArButton, ArChip, ArDialog, ArSlot, RouterLink, ArSelect, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="Spares due"
      [subtitle]="subtitle()"
      help="Filters, fan kits, oils: the parts each machine model wears out, and when. A daily check matches every machine on the installed base to these rules; a part shows here once it's within its lead time. Quote a customer's due parts in one go, or record that the part was changed to restart its clock."
    >
      @if (canManage()) {
        <button
          ar-button
          type="button"
          variant="ghost"
          icon="refresh"
          [disabled]="busy() === 'scan'"
          (click)="scan()"
        >
          {{ busy() === 'scan' ? 'Checking…' : 'Check now' }}
        </button>
        <a ar-button variant="ghost" icon="settings" routerLink="/spares/rules">
          Rules ({{ rules().length }})
        </a>
        <button ar-button type="button" variant="ghost" icon="send" (click)="openReminders()">
          Customer reminders{{ reminders().enabled ? ' · on' : '' }}
        </button>
      }
    </ar-topbar>

    <div class="sp ar-scroll">
      @if (error(); as e) {
        <p class="sp__err" role="alert">{{ e }}</p>
      }
      @if (notice(); as n) {
        <p class="sp__ok" role="status">
          {{ n }}
          @if (quotedRef()) {
            <a routerLink="/quotations">Open Quotations →</a>
          }
        </p>
      }

      @if (loading()) {
        <ar-state [loading]="true" />
      } @else if (groups().length === 0) {
        <div class="sp__empty">
          <p class="sp__empty-title">Nothing is due.</p>
          @if (rules().length === 0) {
            <p class="sp__hint">
              Add a rule (for example: every Atlas Copco GA 37 needs 2 × AF-2901 air filters every
              120 days) and the machines on your installed base are checked against it every day.
            </p>
          }
        </div>
      } @else {
        @for (g of groups(); track g.contactId) {
          <section class="grp" [attr.aria-label]="g.name">
            <header class="grp__h">
              <b>{{ g.name }}</b>
              <span class="grp__n"
                >{{ g.rows.length }} part{{ g.rows.length === 1 ? '' : 's' }}</span
              >
              @if (canQuote() && dueIds(g.rows).length > 0) {
                <button
                  ar-button
                  type="button"
                  variant="primary"
                  [disabled]="busy() === g.contactId"
                  (click)="quote(g.contactId, g.rows)"
                >
                  {{
                    busy() === g.contactId
                      ? 'Quoting…'
                      : 'Quote ' +
                        dueIds(g.rows).length +
                        ' due part' +
                        (dueIds(g.rows).length === 1 ? '' : 's')
                  }}
                </button>
              }
              @if (canReorder()) {
                <button
                  ar-button
                  type="button"
                  variant="ghost"
                  icon="send"
                  title="Send the customer their spares re-order link"
                  (click)="reorderFor.set({ id: g.contactId, name: g.name })"
                >
                  Re-order link
                </button>
              }
            </header>
            <ul class="rows">
              @for (r of g.rows; track r.id) {
                <li class="row">
                  <div class="row__main">
                    <b>{{ r.description }}</b> <span class="ar-mono">{{ r.partNumber }}</span> ×
                    {{ r.quantity }}
                    <span class="row__meta">
                      {{ r.machine }}
                      @if (r.serialNumber) {
                        · <span class="ar-mono">{{ r.serialNumber }}</span>
                      }
                      @if (r.site) {
                        · {{ r.site }}
                      }
                    </span>
                  </div>
                  <ar-chip [tone]="tone(r)" [dot]="true">{{ dueLabel(r) }}</ar-chip>
                  @if (r.callRequestedAtUtc) {
                    <ar-chip tone="amber">Asked for a call</ar-chip>
                  } @else if (r.followedUpAtUtc) {
                    <ar-chip tone="neutral"
                      >Followed up{{ r.followUpCount > 1 ? ' ' + r.followUpCount + '×, last' : '' }}
                      {{ shortDate(r.followedUpAtUtc) }}</ar-chip
                    >
                  } @else if (r.remindedAtUtc) {
                    <ar-chip tone="neutral">Reminded {{ shortDate(r.remindedAtUtc) }}</ar-chip>
                  }
                  @if (r.state === 'Quoted') {
                    <a class="row__link" routerLink="/quotations">Quoted →</a>
                  }
                  @if (canManage()) {
                    <button
                      ar-button
                      type="button"
                      variant="ghost"
                      [disabled]="busy() === r.id"
                      (click)="replaced(r)"
                    >
                      Changed today
                    </button>
                    @if (r.state === 'Due') {
                      <button
                        ar-button
                        type="button"
                        variant="ghost"
                        [disabled]="busy() === r.id"
                        (click)="dismiss(r)"
                      >
                        Dismiss
                      </button>
                    }
                  }
                </li>
              }
            </ul>
          </section>
        }
      }
    </div>

    @if (reorderFor(); as r) {
      <ar-slot
        [slot]="slot"
        panel="reorder-link"
        [inputs]="{ contactId: r.id, contactName: r.name }"
        [outputs]="{ closed: closeReorder }"
      />
    }

    @if (remindersOpen()) {
      <ar-dialog title="Remind customers on WhatsApp" (dismiss)="remindersOpen.set(false)">
        <p class="sp__hint">
          Once a day, each customer with parts coming due gets one message listing them, from your
          approved template. Body values in order: customer name, the parts due, the earliest due
          date. The first quick-reply button (e.g. “Send quotation”) drafts the quote for all their
          due parts; the second (e.g. “Call me”) alerts the team. A URL button ending in
          <span class="ar-mono">/r/&#123;&#123;1&#125;&#125;</span> (e.g. “Re-order online”) opens
          the customer's own re-order page; it needs the re-order portal switched on. Each part is
          reminded once, then followed up up to three times if you choose.
        </p>
        <label class="rem__check" for="sp-rem-on">
          <input
            id="sp-rem-on"
            type="checkbox"
            [checked]="remEnabled()"
            (change)="remEnabled.set($any($event.target).checked)"
          />
          Send reminders automatically
        </label>
        <label class="ar-field" for="sp-rem-tpl">
          <span class="ar-field__label">Approved WhatsApp template</span>
          <select
            required
            id="sp-rem-tpl"
            class="ar-field__input"
            [value]="remTemplateId()"
            (change)="remTemplateId.set($any($event.target).value)"
          >
            <option value="">Choose a template…</option>
            @for (t of templates(); track t.id) {
              <option [value]="t.id">{{ t.name }} ({{ t.lang }})</option>
            }
          </select>
        </label>
        <label class="ar-field" for="sp-rem-fu">
          <span class="ar-field__label"
            >Follow up if there's no answer after (days)
            <span class="ar-field__opt"
              >(0 = no follow-up; a tap or any message counts as an answer)</span
            ></span
          >
          <input
            id="sp-rem-fu"
            class="ar-field__input"
            inputmode="numeric"
            [value]="remFollowUpDays()"
            (input)="remFollowUpDays.set($any($event.target).value)"
          />
        </label>
        @if (remFollowUpDays() !== '0' && remFollowUpDays().trim() !== '') {
          <label class="ar-field" for="sp-rem-max">
            <span class="ar-field__label"
              >Follow-ups at most
              <span class="ar-field__opt">(each the same number of days after the last)</span></span
            >
            <select
              id="sp-rem-max"
              class="ar-field__input"
              [value]="remMaxFollowUps()"
              (change)="remMaxFollowUps.set($any($event.target).value)"
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
            </select>
          </label>
          <label class="ar-field" for="sp-rem-futpl">
            <span class="ar-field__label"
              >Follow-up template
              <span class="ar-field__opt"
                >(optional; the reminder is sent again if blank)</span
              ></span
            >
            <select
              id="sp-rem-futpl"
              class="ar-field__input"
              [value]="remFollowUpTemplateId()"
              (change)="remFollowUpTemplateId.set($any($event.target).value)"
            >
              <option value="">Same as the reminder</option>
              @for (t of templates(); track t.id) {
                <option [value]="t.id">{{ t.name }} ({{ t.lang }})</option>
              }
            </select>
          </label>
        }
        @if (remError(); as e) {
          <p class="sp__err" role="alert">{{ e }}</p>
        }
        <div dialogActions>
          <button ar-button type="button" variant="ghost" (click)="remindersOpen.set(false)">
            Close
          </button>
          <button
            ar-button
            type="button"
            variant="ghost"
            [disabled]="busy() === 'remind' || !reminders().enabled"
            (click)="remindNow()"
          >
            {{ busy() === 'remind' ? 'Sending…' : 'Send due reminders now' }}
          </button>
          <button
            ar-button
            type="button"
            variant="primary"
            [disabled]="busy() === 'rem-save'"
            (click)="saveReminders()"
          >
            {{ busy() === 'rem-save' ? 'Saving…' : 'Save' }}
          </button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    :host {
      display: flex;
      flex-direction: column;
      min-height: 0;
      height: 100%;
    }
    .sp {
      padding: var(--ar-space-4) var(--ar-space-5) var(--ar-space-8);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3h);
    }
    .grp {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card);
      padding: var(--ar-space-3) var(--ar-space-3h);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .grp__h {
      display: flex;
      gap: var(--ar-space-2h);
      align-items: center;
      flex-wrap: wrap;
      font: 500 var(--ar-fs-md) var(--ar-font-sans);
    }
    .grp__n {
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-sm);
      flex: 1;
    }
    .rows {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
    }
    .row {
      display: flex;
      gap: var(--ar-space-2h);
      align-items: center;
      flex-wrap: wrap;
      padding: var(--ar-space-2) 0;
      border-top: 1px solid var(--ar-line-100, #eef0f2);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .row__main {
      flex: 1 1 280px;
      min-width: 0;
    }
    .row__meta {
      display: block;
      color: var(--ar-ink-500);
      font-size: var(--ar-fs-xs);
    }
    .row__link {
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-teal-700, #0f766e);
    }
    .rules {
      list-style: none;
      margin: 0 0 var(--ar-space-3);
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
      font: 400 var(--ar-fs-sm)/1.45 var(--ar-font-sans);
    }
    .rules li {
      display: flex;
      gap: var(--ar-space-2);
      justify-content: space-between;
      align-items: flex-start;
    }
    .rules small {
      display: block;
      color: var(--ar-ink-500);
    }
    .rules__x {
      border: 0;
      background: none;
      font-size: var(--ar-fs-lg);
      cursor: pointer;
      color: var(--ar-ink-500);
    }
    .rule-form {
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      padding: var(--ar-space-2h) var(--ar-space-3);
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .rule-form legend {
      font: 600 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
      padding: 0 var(--ar-space-1);
    }
    .rule-form__row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
      gap: var(--ar-space-2);
    }
    .rem__check {
      display: flex;
      gap: var(--ar-space-2);
      align-items: center;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .sp__empty {
      display: grid;
      gap: var(--ar-space-1h);
      padding: var(--ar-space-6) var(--ar-space-5);
      border: 1px dashed var(--ar-line-300);
      border-radius: var(--ar-radius-card);
      background: var(--ar-white);
    }
    .sp__empty-title {
      margin: 0;
      font: 600 var(--ar-fs-md) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .sp__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm)/1.5 var(--ar-font-sans);
      color: var(--ar-ink-500);
      max-width: 75ch;
    }
    .sp__err {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-bad-600, #b42318);
    }
    .sp__ok {
      margin: 0;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-good-600, #067647);
    }
    .sp__ok a {
      margin-left: var(--ar-space-1h);
      color: var(--ar-teal-700, #0f766e);
    }
    @include bp.phone {
      .sp {
        padding-inline: var(--ar-space-3);
      }
    }
  `,
})
export class ArSpares {
  private readonly dialogs = inject(ConfirmService);
  private readonly api = inject(SparesService);
  private readonly permissions = inject(PermissionService);
  protected readonly canManage = grantedPolicy('AutoReach.InstalledBase.Update', this.permissions);
  protected readonly canQuote = grantedPolicy('AutoReach.Quotations.Create', this.permissions);
  protected readonly canReorder = grantedPolicy(
    'AutoReach.ReorderPortal.SendLinks',
    this.permissions,
  );
  protected readonly slot = CRM_SLOT;
  protected readonly reorderFor = signal<{ id: string; name: string } | null>(null);
  protected readonly closeReorder = () => this.reorderFor.set(null);

  protected readonly due = signal<SpareReorderDto[]>([]);
  protected readonly rules = signal<ConsumableRuleDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly quotedRef = signal<string | null>(null);

  protected readonly rulesOpen = signal(false);

  // ---- Customer reminders -------------------------------------------------------------
  private readonly templatesApi = inject(TemplateService);
  protected readonly reminders = signal<SparesReminderSettingsDto>({
    enabled: false,
    templateId: null,
    followUpAfterDays: 0,
    maxFollowUps: 1,
  });
  protected readonly remFollowUpDays = signal('0');
  protected readonly remMaxFollowUps = signal('1');
  protected readonly remFollowUpTemplateId = signal('');
  protected readonly remindersOpen = signal(false);
  protected readonly remEnabled = signal(false);
  protected readonly remTemplateId = signal('');
  protected readonly remError = signal<string | null>(null);
  protected readonly templates = signal<{ id: string; name: string; lang: string }[]>([]);

  protected shortDate(isoDate: string): string {
    return new Date(isoDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }

  protected async openReminders(): Promise<void> {
    this.remError.set(null);
    this.remEnabled.set(this.reminders().enabled);
    this.remTemplateId.set(this.reminders().templateId ?? '');
    this.remFollowUpDays.set(String(this.reminders().followUpAfterDays ?? 0));
    this.remFollowUpTemplateId.set(this.reminders().followUpTemplateId ?? '');
    this.remMaxFollowUps.set(String(this.reminders().maxFollowUps ?? 1));
    this.remindersOpen.set(true);
    if (this.templates().length) return;
    try {
      const list = await firstValueFrom(
        this.templatesApi.getList({ status: TemplateStatus.Approved, maxResultCount: 200 }),
      );
      this.templates.set(
        (list.items ?? []).map((t) => ({
          id: t.id!,
          name: t.name ?? 'Template',
          lang: t.languageCode ?? '',
        })),
      );
    } catch (e: unknown) {
      this.remError.set(this.problem(e, 'Could not load the templates.'));
    }
  }

  protected async saveReminders(): Promise<void> {
    if (this.remEnabled() && !this.remTemplateId()) {
      this.remError.set('Choose an approved template before switching reminders on.');
      return;
    }
    this.busy.set('rem-save');
    this.remError.set(null);
    try {
      const days = Number(this.remFollowUpDays().trim() || '0');
      if (!Number.isInteger(days) || days < 0 || days > 30) {
        this.remError.set('Follow up after 0 (off) to 30 days.');
        return;
      }
      const input: SparesReminderSettingsDto = {
        enabled: this.remEnabled(),
        templateId: this.remTemplateId() || null,
        followUpAfterDays: days,
        followUpTemplateId: days > 0 ? this.remFollowUpTemplateId() || null : null,
        maxFollowUps: days > 0 ? Number(this.remMaxFollowUps()) || 1 : 1,
      };
      this.reminders.set(await firstValueFrom(this.api.updateReminderSettings(input)));
      this.notice.set(
        input.enabled
          ? 'Customer reminders are on. They go out with the daily check.'
          : 'Customer reminders are off.',
      );
      this.remindersOpen.set(false);
    } catch (e: unknown) {
      this.remError.set(this.problem(e, 'The settings could not be saved.'));
    } finally {
      this.busy.set(null);
    }
  }

  protected async remindNow(): Promise<void> {
    this.busy.set('remind');
    this.remError.set(null);
    try {
      const n = await firstValueFrom(this.api.remind());
      this.notice.set(
        n ? `${n} customer${n === 1 ? '' : 's'} reminded.` : 'Nobody is due a reminder right now.',
      );
      this.remindersOpen.set(false);
      await this.load();
    } catch (e: unknown) {
      this.remError.set(this.problem(e, 'The reminders could not be sent.'));
    } finally {
      this.busy.set(null);
    }
  }
  protected readonly draft = signal<SaveConsumableRuleInput>({ ...EMPTY_RULE });
  protected readonly ruleError = signal<string | null>(null);

  protected readonly groups = computed(() => {
    const map = new Map<string, { contactId: string; name: string; rows: SpareReorderDto[] }>();
    for (const r of this.due()) {
      const g = map.get(r.contactId) ?? {
        contactId: r.contactId,
        name: r.contactName || 'Unknown customer',
        rows: [],
      };
      g.rows.push(r);
      map.set(r.contactId, g);
    }
    return [...map.values()].sort(
      (a, b) =>
        Math.min(...a.rows.map((r) => r.daysToDue)) - Math.min(...b.rows.map((r) => r.daysToDue)),
    );
  });

  protected readonly subtitle = computed(() => {
    const n = this.due().filter((r) => r.state === 'Due').length;
    return `${n} part${n === 1 ? '' : 's'} due across ${this.groups().length} customer${this.groups().length === 1 ? '' : 's'}`;
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      if (this.canManage()) {
        firstValueFrom(this.api.getReminderSettings())
          .then((r) => this.reminders.set(r))
          .catch(() => undefined);
      }
      const [due, rules] = await Promise.all([
        firstValueFrom(this.api.getDue()),
        firstValueFrom(this.api.getRules()),
      ]);
      this.due.set(due);
      this.rules.set(rules);
    } catch (e: unknown) {
      this.error.set(this.problem(e, 'Could not load spares.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected dueIds(rows: SpareReorderDto[]): string[] {
    return rows.filter((r) => r.state === 'Due').map((r) => r.id);
  }

  protected tone(r: SpareReorderDto): ChipTone {
    return r.state === 'Quoted'
      ? 'teal'
      : r.daysToDue < 0
        ? 'bad'
        : r.daysToDue <= 7
          ? 'warn'
          : 'neutral';
  }

  protected dueLabel(r: SpareReorderDto): string {
    if (r.daysToDue < 0) return `overdue ${-r.daysToDue}d`;
    if (r.daysToDue === 0) return 'due today';
    return `due in ${r.daysToDue}d`;
  }

  protected set<K extends keyof SaveConsumableRuleInput>(key: K, value: string): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  protected async scan(): Promise<void> {
    await this.act('scan', async () => {
      const n = await firstValueFrom(this.api.scan());
      this.notice.set(n ? `${n} part${n === 1 ? '' : 's'} newly due.` : 'Nothing new is due.');
      await this.load();
    });
  }

  protected async quote(contactId: string, rows: SpareReorderDto[]): Promise<void> {
    await this.act(contactId, async () => {
      const ids = this.dueIds(rows);

      const result = await firstValueFrom(this.api.quote(ids));
      this.quotedRef.set(result.reference);
      this.notice.set(
        `Draft ${result.reference} created for ${inr(result.subtotalInPaise)}` +
          (result.unpriced ? `; ${result.unpriced} line(s) need a price.` : '.'),
      );
      await this.load();
    });
  }

  protected async replaced(r: SpareReorderDto): Promise<void> {
    await this.act(r.id, async () => {
      await firstValueFrom(this.api.markReplaced(r.id, new Date().toISOString().slice(0, 10)));
      this.due.update((list) => list.filter((x) => x.id !== r.id));
      this.notice.set(
        `${r.description} recorded as changed. The next one falls due in the rule's interval.`,
      );
    });
  }

  protected async dismiss(r: SpareReorderDto): Promise<void> {
    await this.act(r.id, async () => {
      await firstValueFrom(this.api.dismiss(r.id));
      this.due.update((list) => list.filter((x) => x.id !== r.id));
    });
  }

  protected async addRule(): Promise<void> {
    const d = this.draft();
    const input: SaveConsumableRuleInput = {
      ...d,
      assetLabel: d.assetLabel.trim(),
      partNumber: d.partNumber.trim(),
      description: d.description?.trim() || null,
      quantityPerMachine: Number(d.quantityPerMachine),
      intervalDays: Number(d.intervalDays),
      leadDays: Number(d.leadDays),
    };
    if (!input.assetLabel || !input.partNumber) {
      this.ruleError.set('Enter the machine and the spare part number.');
      return;
    }
    if (
      !(input.quantityPerMachine > 0) ||
      !Number.isInteger(input.intervalDays) ||
      input.intervalDays < 1 ||
      !Number.isInteger(input.leadDays) ||
      input.leadDays < 0 ||
      input.leadDays >= input.intervalDays
    ) {
      this.ruleError.set(
        'Use a quantity above 0, an interval in whole days, and a lead time shorter than the interval.',
      );
      return;
    }
    this.busy.set('rule');
    this.ruleError.set(null);
    try {
      const created = await firstValueFrom(this.api.createRule(input));
      this.rules.update((list) => [...list, created]);
      this.draft.set({ ...EMPTY_RULE });
    } catch (e: unknown) {
      this.ruleError.set(this.problem(e, 'The rule could not be added.'));
    } finally {
      this.busy.set(null);
    }
  }

  protected async deleteRule(u: ConsumableRuleDto): Promise<void> {
    if (
      !(await this.dialogs.delete(
        'this rule',
        `${u.assetLabel} (${u.partNumber})`,
        'Parts it put on this board are dismissed.',
      ))
    )
      return;
    try {
      await firstValueFrom(this.api.deleteRule(u.id));
      this.rules.update((list) => list.filter((x) => x.id !== u.id));
      await this.load();
    } catch (e: unknown) {
      this.ruleError.set(this.problem(e, 'The rule could not be deleted.'));
    }
  }

  private async act(key: string, work: () => Promise<void>): Promise<void> {
    this.busy.set(key);
    this.error.set(null);
    this.notice.set(null);
    this.quotedRef.set(null);
    try {
      await work();
    } catch (e: unknown) {
      this.error.set(this.problem(e, 'That did not work. Try again.'));
    } finally {
      this.busy.set(null);
    }
  }

  private problem(e: unknown, fallback: string): string {
    return readApiError(e, fallback);
  }
}
