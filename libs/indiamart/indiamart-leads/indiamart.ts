import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { TemplateService as TemplateApi, TemplateStatus } from '@autoreach/api/messaging';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  IndiaMartLeadStatus,
  IndiaMartReplyStatus,
  IndiaMartService,
  type IndiaMartLeadDetailDto,
  type IndiaMartLeadDto,
  type IndiaMartSettingsDto,
  type IndiaMartSummaryDto,
  type IndiaMartSyncRunDto,
} from '@autoreach/api/india-mart/india-mart.service';
import { ArBanner, ArButton, ArCard, ArChip, ArDialog } from '@autoreach/ui';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArGrid } from '@autoreach/ui/grid';
import {
  channelLabel,
  leadLabel,
  leadsToCsv,
  leadTone,
  minuteToTime,
  outcomeTone,
  replyLabel,
  replyTone,
  timeToMinute,
} from './indiamart.logic';

/** The most leads one export fetches, so a very large list cannot hang the browser. */
const MAX_EXPORT = 20000;

function when(utc: string | null | undefined): string {
  return utc
    ? new Date(utc).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
}

type Tab = 'leads' | 'settings' | 'runs';

/**
 * IndiaMART buyer enquiries: a dashboard, the lead list and detail, the reply and sync settings, and the sync log.
 * The IndiaMART API client is not implemented until IndiaMART's documentation and a CRM key are available, so "Fetch now"
 * reports that plainly instead of pretending. Replies stay off until an administrator turns them on here.
 */
@Component({
  selector: 'ar-indiamart',
  imports: [
    ArTopbar,
    ArButton,
    ArCard,
    ArChip,
    ArBanner,
    ArDialog,
    RouterLink,
    ArGrid,
    GridModule,
    FormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="IndiaMART leads"
      subtitle="Buyer enquiries from IndiaMART, answered by WhatsApp and email"
      help="Leads become contacts and enquiries once. Replies are off until you turn them on in Settings."
    >
      <button ar-button variant="primary" [disabled]="busy()" (click)="syncNow()">
        Fetch leads now
      </button>
    </ar-topbar>

    <div class="im ar-scroll">
      @if (notice(); as n) {
        <ar-banner [tone]="n.tone">{{ n.text }}</ar-banner>
      }
      @if (settings(); as s) {
        @if (!s.clientAvailable) {
          <ar-banner tone="warn">
            The IndiaMART lead connection is not built yet: it needs IndiaMART's API documentation
            and your CRM key. Settings, replies, approval and the lead list work; fetching leads
            does not.
          </ar-banner>
        }
      }

      @if (summary(); as m) {
        <div class="im__tiles">
          <button class="im__tile" (click)="filterBy({})">
            <b>{{ m.total }}</b
            ><span>Total leads</span>
          </button>
          <button class="im__tile" (click)="filterBy({ replyStatus: none })">
            <b>{{ m.new }}</b
            ><span>New</span>
          </button>
          <button class="im__tile" (click)="filterBy({ replyStatus: sent })">
            <b>{{ m.replied }}</b
            ><span>Replied</span>
          </button>
          <button class="im__tile" (click)="filterBy({ replyStatus: needsApproval })">
            <b>{{ m.pendingReplies }}</b
            ><span>Pending replies ({{ m.awaitingApproval }} to approve)</span>
          </button>
          <button class="im__tile" (click)="filterBy({ replyStatus: failedReply })">
            <b>{{ m.failedReplies }}</b
            ><span>Failed replies</span>
          </button>
          <button class="im__tile" (click)="filterBy({})">
            <b>{{ m.converted }}</b
            ><span>Converted</span>
          </button>
          <button class="im__tile" (click)="filterBy({ followUp: true })">
            <b>{{ m.followUpRequired }}</b
            ><span>Follow-up required</span>
          </button>
          <button class="im__tile" (click)="filterBy({ status: failedImport })">
            <b>{{ m.failedImports }}</b
            ><span>Failed imports</span>
          </button>
        </div>
      }

      <div class="im__tabs" role="tablist">
        <button role="tab" [attr.aria-selected]="tab() === 'leads'" (click)="tab.set('leads')">
          Leads
        </button>
        <button
          role="tab"
          [attr.aria-selected]="tab() === 'settings'"
          (click)="tab.set('settings')"
        >
          Settings
        </button>
        <button role="tab" [attr.aria-selected]="tab() === 'runs'" (click)="tab.set('runs')">
          Sync log
        </button>
      </div>

      @switch (tab()) {
        @case ('leads') {
          <ar-card heading="Leads">
            <div class="im__filters">
              <input
                type="search"
                placeholder="Search buyer, mobile, product, lead id"
                [ngModel]="query()"
                (ngModelChange)="query.set($event)"
                (keyup.enter)="search()"
                aria-label="Search leads"
              />
              <button ar-button variant="ghost" (click)="search()">Search</button>
              <button
                ar-button
                variant="ghost"
                [disabled]="busy() || !total()"
                (click)="exportLeads()"
              >
                Export
              </button>
            </div>
            <ejs-grid
              arGrid="indiamart-leads"
              [arGridTools]="false"
              [dataSource]="leads()"
              aria-label="IndiaMART leads"
            >
              <e-columns>
                <e-column headerText="Lead date" width="130">
                  <ng-template #template let-l>{{
                    when(l.enquiredAtUtc ?? l.creationTime)
                  }}</ng-template>
                </e-column>
                <e-column headerText="Buyer" width="160">
                  <ng-template #template let-l>
                    <div>
                      {{ l.buyerName || '—' }}<span class="im__muted block">{{ l.company }}</span>
                    </div>
                  </ng-template>
                </e-column>
                <e-column headerText="Mobile" width="120"
                  ><ng-template #template let-l>{{ l.mobile || '—' }}</ng-template></e-column
                >
                <e-column headerText="Product" width="170"
                  ><ng-template #template let-l>{{ l.product || '—' }}</ng-template></e-column
                >
                <e-column headerText="Requirement" width="220"
                  ><ng-template #template let-l>{{ l.message || '—' }}</ng-template></e-column
                >
                <e-column headerText="Status" width="130">
                  <ng-template #template let-l
                    ><ar-chip [tone]="leadTone(l.status, l.converted)">{{
                      leadLabel(l.status, l.converted)
                    }}</ar-chip></ng-template
                  >
                </e-column>
                <e-column headerText="Reply" width="140">
                  <ng-template #template let-l
                    ><ar-chip [tone]="replyTone(l.replyStatus)">{{
                      replyLabel(l.replyStatus)
                    }}</ar-chip></ng-template
                  >
                </e-column>
                <e-column headerText="Source" width="90"
                  ><ng-template #template>IndiaMART</ng-template></e-column
                >
                <e-column headerText="Actions" width="120">
                  <ng-template #template let-l
                    ><button ar-button variant="ghost" (click)="open(l)">View</button></ng-template
                  >
                </e-column>
              </e-columns>
            </ejs-grid>
            <div class="im__pager">
              <span>{{ pageRange() }}</span>
              <label
                >Per page
                <select [ngModel]="pageSize()" (ngModelChange)="setPageSize($event)">
                  @for (n of pageSizes; track n) {
                    <option [ngValue]="n">{{ n }}</option>
                  }
                </select></label
              >
              <button
                ar-button
                variant="ghost"
                [disabled]="page() === 0"
                (click)="goTo(page() - 1)"
              >
                Previous
              </button>
              <button ar-button variant="ghost" [disabled]="!hasNext()" (click)="goTo(page() + 1)">
                Next
              </button>
            </div>
          </ar-card>
        }
        @case ('settings') {
          @if (form(); as f) {
            <ar-card heading="Connection">
              <div class="im__form">
                <label
                  >API key
                  <input
                    type="password"
                    autocomplete="off"
                    [placeholder]="
                      settings()?.hasApiKey ? 'Stored — type to replace' : 'Paste the CRM key'
                    "
                    [ngModel]="apiKey()"
                    (ngModelChange)="apiKey.set($event)"
                /></label>
                <label
                  >API base URL
                  <input
                    type="url"
                    [(ngModel)]="f.baseUrl"
                    placeholder="https://… (from IndiaMART's documentation)"
                /></label>
                <label
                  >First sync from
                  <input
                    type="date"
                    [ngModel]="dateValue(f.initialSyncFromUtc)"
                    (ngModelChange)="f.initialSyncFromUtc = $event ? $event + 'T00:00:00Z' : null"
                /></label>
                <label
                  >Sync every (minutes)
                  <input type="number" min="5" max="1440" [(ngModel)]="f.syncIntervalMinutes"
                /></label>
                <label
                  >Retries on a temporary failure
                  <input type="number" min="0" max="10" [(ngModel)]="f.maxRetries"
                /></label>
                <label class="im__check"
                  ><input type="checkbox" [(ngModel)]="f.syncEnabled" /> Fetch leads
                  automatically</label
                >
              </div>
              <p class="im__muted">
                The key is stored encrypted on the server and is never shown again.
              </p>
            </ar-card>

            <ar-card heading="Replies">
              <ar-banner tone="warn"
                >Automatic replies are off until you turn them on. Nothing is sent to a buyer
                without a WhatsApp channel and approved template, or email, below.</ar-banner
              >
              <div class="im__form">
                <label class="im__check"
                  ><input type="checkbox" [(ngModel)]="f.autoReplyEnabled" /> Send replies
                  automatically</label
                >
                <label class="im__check"
                  ><input type="checkbox" [(ngModel)]="f.requireApproval" /> Ask a person to approve
                  each reply first</label
                >
                <label class="im__check"
                  ><input type="checkbox" [(ngModel)]="f.replyByEmail" /> Reply by email</label
                >
                <label
                  >WhatsApp number
                  <select [ngModel]="f.replyChannelId" (ngModelChange)="chooseChannel(f, $event)">
                    <option [ngValue]="null">None (no WhatsApp reply)</option>
                    @for (c of channels(); track c.id) {
                      <option [ngValue]="c.id">{{ c.displayName }} ({{ c.displayPhone }})</option>
                    }
                  </select></label
                >
                <label
                  >WhatsApp template
                  <select [(ngModel)]="f.whatsAppTemplateId" [disabled]="!f.replyChannelId">
                    <option [ngValue]="null">Choose an approved template…</option>
                    @for (t of templates(); track t.id) {
                      <option [ngValue]="t.id">{{ t.name }} ({{ t.language }})</option>
                    }
                  </select></label
                >
                @if (f.replyChannelId && !templates().length) {
                  <small>This number has no approved templates yet.</small>
                } @else {
                  <small>
                    The template needs 3 variables, filled with the buyer's name, the product and
                    your company name.
                  </small>
                }
                <label
                  >Reply text
                  <select [(ngModel)]="f.replyMode">
                    <option [ngValue]="0">Fixed text (your template)</option>
                    <option [ngValue]="1">Written by AI for each buyer</option>
                  </select></label
                >
                @if (f.replyMode === 1) {
                  <small>
                    The AI thanks the buyer and asks up to three clarifying questions. It never
                    quotes a price, stock, delivery time or warranty; a reply that does is replaced
                    by your fixed text. AI text goes by email. WhatsApp keeps the approved template.
                  </small>
                  <label
                    >Tone or extra guidance (optional)
                    <textarea rows="3" maxlength="500" [(ngModel)]="f.aiGuidance"></textarea>
                  </label>
                }
                <label>Company name in replies <input [(ngModel)]="f.companyName" /></label>
                <label>Email subject <input [(ngModel)]="f.emailSubject" /></label>
                <label
                  >Delay before replying (minutes)
                  <input type="number" min="0" [(ngModel)]="f.replyDelayMinutes"
                /></label>
                <label
                  >Replies per lead, per channel
                  <input type="number" min="1" max="5" [(ngModel)]="f.maxRepliesPerLead"
                /></label>
                <label
                  >Working hours from
                  <input
                    type="time"
                    [ngModel]="time(f.workStartMinute)"
                    (ngModelChange)="f.workStartMinute = minute($event)"
                /></label>
                <label
                  >Working hours to
                  <input
                    type="time"
                    [ngModel]="time(f.workEndMinute)"
                    (ngModelChange)="f.workEndMinute = minute($event)"
                /></label>
                <label
                  >Minutes from UTC (India: 330)
                  <input type="number" [(ngModel)]="f.utcOffsetMinutes"
                /></label>
                <label
                  >Never reply when the enquiry mentions (comma separated)
                  <input [(ngModel)]="f.excludedKeywords"
                /></label>
                <label class="im__wide"
                  >Reply text — use &#123;name&#125;, &#123;product&#125;, &#123;company&#125;
                  <textarea rows="8" [(ngModel)]="f.replyBody"></textarea>
                </label>
              </div>
              <p class="im__muted">
                The reply can only contain your own text and those three details. It never states
                prices, stock or delivery.
              </p>
              <button ar-button variant="primary" [disabled]="busy()" (click)="saveSettings()">
                Save settings
              </button>
            </ar-card>

            @if (settings(); as s) {
              <ar-card heading="Status">
                <p class="im__muted">
                  Last success {{ when(s.lastSuccessUtc) }} · last failure
                  {{ when(s.lastFailureUtc) }} · next sync {{ when(s.nextSyncUtc) }}
                </p>
                @if (s.lastError) {
                  <p class="im__error">{{ s.lastError }}</p>
                }
              </ar-card>
            }
          }
        }
        @case ('runs') {
          <ar-card heading="Sync log">
            <ejs-grid arGrid="indiamart-runs" [dataSource]="runs()" aria-label="Sync log">
              <e-columns>
                <e-column headerText="Started" width="140"
                  ><ng-template #template let-r
                    >{{ when(r.startedAtUtc) }}{{ r.manual ? ' (manual)' : '' }}</ng-template
                  ></e-column
                >
                <e-column headerText="Result" width="110"
                  ><ng-template #template let-r
                    ><ar-chip [tone]="r.succeeded ? 'good' : 'bad'">{{
                      r.succeeded ? 'OK' : 'Failed'
                    }}</ar-chip></ng-template
                  ></e-column
                >
                <e-column headerText="Fetched" field="fetched" width="90" />
                <e-column headerText="Saved" field="saved" width="90" />
                <e-column headerText="Duplicates" field="duplicates" width="100" />
                <e-column headerText="Failed" field="failed" width="90" />
                <e-column headerText="Error" width="300"
                  ><ng-template #template let-r
                    ><span class="im__error">{{ r.error }}</span></ng-template
                  ></e-column
                >
              </e-columns>
            </ejs-grid>
          </ar-card>
        }
      }
    </div>

    @if (detail(); as d) {
      <ar-dialog
        [title]="d.buyerName || 'IndiaMART lead'"
        width="min(720px, calc(100vw - 32px))"
        (dismiss)="detail.set(null)"
      >
        <div class="im__detail">
          <p class="im__muted">
            Lead {{ d.externalId }} · {{ when(d.enquiredAtUtc ?? d.creationTime) }}
          </p>
          <p>
            <b>{{ d.product || 'No product' }}</b> {{ d.quantity ? '· ' + d.quantity : '' }}
          </p>
          <p>{{ d.message }}</p>
          <p class="im__muted">
            {{ d.company }} · {{ d.mobile }} · {{ d.email }} · {{ d.city
            }}{{ d.state ? ', ' + d.state : '' }}
          </p>
          @if (d.error) {
            <p class="im__error">Import: {{ d.error }}</p>
          }
          <p>
            <ar-chip [tone]="leadTone(d.status, d.converted)">{{
              leadLabel(d.status, d.converted)
            }}</ar-chip>
            <ar-chip [tone]="replyTone(d.replyStatus)"
              >Reply: {{ replyLabel(d.replyStatus) }}</ar-chip
            >
            @if (d.enquiryId) {
              <a [routerLink]="['/enquiries', d.enquiryId]">Open enquiry</a>
            }
            @if (d.contactId) {
              <a [routerLink]="['/contacts', d.contactId]">Open contact</a>
            }
          </p>
          @if (d.replyError) {
            <p class="im__error">{{ d.replyError }}</p>
          }
          @if (d.draftSource) {
            <p class="im__muted">
              {{ draftLabel(d.draftSource) }}{{ d.draftNote ? ': ' + d.draftNote : '' }}
            </p>
          }

          <h4>Reply history</h4>
          @for (r of d.replies; track r.id) {
            <div class="im__reply">
              <ar-chip [tone]="outcomeTone(r.outcome)">{{ channelLabel(r.channel) }}</ar-chip>
              {{ when(r.creationTime) }}
              <pre>{{ r.body }}</pre>
              @if (r.detail) {
                <span class="im__error">{{ r.detail }}</span>
              }
            </div>
          } @empty {
            <p class="im__muted">Nothing sent yet.</p>
          }

          @if (d.status === imported && d.replyStatus !== sent) {
            <h4>Reply now</h4>
            <textarea
              rows="6"
              [ngModel]="manualText()"
              (ngModelChange)="manualText.set($event)"
              aria-label="Reply text"
            ></textarea>
            @if (d.draftSource) {
              <button ar-button variant="ghost" [disabled]="busy()" (click)="regenerate(d)">
                Write the draft again
              </button>
            }
            <p class="im__muted">
              Goes by email, and by WhatsApp when the buyer wrote to you in the last 24 hours.
            </p>
            <button
              ar-button
              variant="primary"
              [disabled]="busy() || !manualText().trim()"
              (click)="sendManual(d)"
            >
              Send reply
            </button>
          }

          <h4>Notes</h4>
          <textarea
            rows="3"
            [ngModel]="notes()"
            (ngModelChange)="notes.set($event)"
            aria-label="Internal notes"
          ></textarea>
          <button ar-button variant="ghost" [disabled]="busy()" (click)="saveNotes(d)">
            Save notes
          </button>
        </div>
        <div dialogActions>
          @if (d.status === failedImport) {
            <button ar-button variant="ghost" [disabled]="busy()" (click)="act(d, 'import')">
              Retry import
            </button>
          }
          @if (d.replyStatus === needsApproval) {
            <button ar-button variant="ghost" [disabled]="busy()" (click)="act(d, 'skip')">
              Don't reply
            </button>
            <button ar-button variant="primary" [disabled]="busy()" (click)="act(d, 'approve')">
              Approve reply
            </button>
          }
          @if (d.replyStatus === failedReply || d.replyStatus === skipped) {
            <button ar-button variant="ghost" [disabled]="busy()" (click)="act(d, 'retry')">
              Try reply again
            </button>
          }
          @if (d.followUpDueUtc && !d.followUpDoneUtc) {
            <button ar-button variant="ghost" [disabled]="busy()" (click)="act(d, 'followup')">
              Follow-up done
            </button>
          }
          <button ar-button variant="ghost" (click)="detail.set(null)">Close</button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    .im {
      display: grid;
      gap: var(--ar-space-3h);
      padding: var(--ar-space-4) var(--ar-space-6) var(--ar-space-8);
      align-content: start;
    }
    .im__tiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: var(--ar-space-2h);
    }
    .im__tile {
      display: grid;
      gap: var(--ar-space-0h);
      text-align: left;
      padding: var(--ar-space-2h) var(--ar-space-3);
      cursor: pointer;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      background: var(--ar-surface, #fff);
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .im__tile b {
      font: 600 var(--ar-fs-xl, 22px) var(--ar-font-sans);
      color: var(--ar-ink-900, inherit);
    }
    .im__tabs {
      display: flex;
      gap: var(--ar-space-1);
      border-bottom: 1px solid var(--ar-line-200);
    }
    .im__tabs button {
      padding: var(--ar-space-2) var(--ar-space-3h);
      border: 0;
      background: none;
      cursor: pointer;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      border-bottom: 2px solid transparent;
    }
    .im__tabs button[aria-selected='true'] {
      border-bottom-color: var(--ar-teal-600, currentColor);
    }
    .im__filters {
      display: flex;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-2h);
    }
    .im__filters input {
      flex: 1;
    }
    .im__form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--ar-space-2h) var(--ar-space-4);
      margin: var(--ar-space-2h) 0;
    }
    .im__form label {
      display: grid;
      gap: var(--ar-space-1);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .im__form .im__check {
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
    }
    .im__wide {
      grid-column: 1 / -1;
    }
    .im__pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: var(--ar-space-3);
      padding-top: var(--ar-space-2);
    }
    .im__muted {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .im__error {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-red-600);
    }
    .im__detail {
      display: grid;
      gap: var(--ar-space-1h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .im__detail textarea,
    .im__form textarea {
      width: 100%;
    }
    .im__reply pre {
      margin: var(--ar-space-1) 0;
      white-space: pre-wrap;
      font: inherit;
    }
    @include bp.small {
      .im {
        padding: var(--ar-space-3) var(--ar-space-4) var(--ar-space-6);
      }
    }
  `,
})
export class ArIndiaMart {
  private readonly api = inject(IndiaMartService);
  private readonly toasts = inject(ToastService);
  private readonly channelStore = inject(ChannelService);
  private readonly templateApi = inject(TemplateApi);
  protected readonly channels = this.channelStore.channels;
  protected readonly templates = signal<{ id: string; name: string; language: string }[]>([]);

  protected readonly tab = signal<Tab>('leads');
  protected readonly settings = signal<IndiaMartSettingsDto | null>(null);
  protected readonly summary = signal<IndiaMartSummaryDto | null>(null);
  protected readonly leads = signal<IndiaMartLeadDto[]>([]);
  protected readonly runs = signal<IndiaMartSyncRunDto[]>([]);
  protected readonly detail = signal<IndiaMartLeadDetailDto | null>(null);
  protected readonly busy = signal(false);
  protected readonly notice = signal<{ tone: 'good' | 'bad' | 'warn'; text: string } | null>(null);
  protected readonly query = signal('');
  protected readonly apiKey = signal('');
  protected readonly manualText = signal('');
  protected readonly notes = signal('');
  protected readonly form = signal<IndiaMartSettingsDto | null>(null);

  private filter: {
    status?: IndiaMartLeadStatus;
    replyStatus?: IndiaMartReplyStatus;
    followUp?: boolean;
  } = {};

  protected readonly imported = IndiaMartLeadStatus.Imported;
  protected readonly failedImport = IndiaMartLeadStatus.Failed;
  protected readonly none = IndiaMartReplyStatus.None;
  protected readonly sent = IndiaMartReplyStatus.Sent;
  protected readonly needsApproval = IndiaMartReplyStatus.PendingApproval;
  protected readonly failedReply = IndiaMartReplyStatus.Failed;
  protected readonly skipped = IndiaMartReplyStatus.Skipped;

  protected readonly when = when;
  protected readonly leadLabel = leadLabel;
  protected readonly leadTone = leadTone;
  protected readonly replyLabel = replyLabel;
  protected readonly replyTone = replyTone;
  protected readonly channelLabel = channelLabel;
  protected readonly outcomeTone = outcomeTone;
  protected readonly time = minuteToTime;
  protected readonly minute = timeToMinute;

  constructor() {
    void this.reload();
  }

  protected dateValue(utc: string | null | undefined): string {
    return utc ? utc.slice(0, 10) : '';
  }

  private async reload(): Promise<void> {
    try {
      const [settings, summary, runs] = await Promise.all([
        firstValueFrom(this.api.getSettings()),
        firstValueFrom(this.api.getSummary()),
        firstValueFrom(this.api.getSyncRuns()),
      ]);
      this.settings.set(settings);
      this.form.set({ ...settings });
      void this.loadTemplates(settings.replyChannelId);
      this.summary.set(summary);
      this.runs.set(runs.items ?? []);
      await this.loadLeads();
    } catch {
      /* the interceptor has shown the error */
    }
  }

  protected readonly pageSizes = [25, 50, 100];
  protected readonly page = signal(0);
  protected readonly pageSize = signal(25);
  protected readonly total = signal(0);
  protected readonly hasNext = computed(() => (this.page() + 1) * this.pageSize() < this.total());
  protected readonly pageRange = computed(() => {
    const total = this.total();
    if (!total) return 'No leads';
    const from = this.page() * this.pageSize() + 1;
    return `${from}–${Math.min(total, from + this.pageSize() - 1)} of ${total}`;
  });

  /** Every lead matching the current search and tile, not just this page, as a CSV file. */
  protected async exportLeads(): Promise<void> {
    this.busy.set(true);
    try {
      const all: IndiaMartLeadDto[] = [];
      const size = 200;
      for (let skip = 0; skip < MAX_EXPORT; skip += size) {
        const r = await firstValueFrom(
          this.api.getLeads({
            skipCount: skip,
            maxResultCount: size,
            filter: this.query().trim() || undefined,
            status: this.filter.status,
            replyStatus: this.filter.replyStatus,
            followUpRequired: this.filter.followUp,
          }),
        );
        all.push(...(r.items ?? []));
        if (all.length >= (r.totalCount ?? 0) || !(r.items ?? []).length) break;
      }
      const blob = new Blob(['\ufeff' + leadsToCsv(all)], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `indiamart-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      this.toasts.success(`${all.length} leads exported.`);
    } catch (e) {
      this.toasts.error(readApiError(e, 'Could not export the leads.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected search(): void {
    this.page.set(0);
    void this.loadLeads();
  }

  protected goTo(page: number): void {
    this.page.set(Math.max(0, page));
    void this.loadLeads();
  }

  protected setPageSize(size: number): void {
    this.pageSize.set(size);
    this.search();
  }

  protected async loadLeads(): Promise<void> {
    const r = await firstValueFrom(
      this.api.getLeads({
        skipCount: this.page() * this.pageSize(),
        maxResultCount: this.pageSize(),
        filter: this.query().trim() || undefined,
        status: this.filter.status,
        replyStatus: this.filter.replyStatus,
        followUpRequired: this.filter.followUp,
      }),
    );
    this.leads.set(r.items ?? []);
    this.total.set(r.totalCount ?? 0);
    // A lead list that shrank (a filter, a retry) can leave the page past the end: go back to the last one.
    if (!(r.items ?? []).length && this.page() > 0) {
      this.page.set(Math.max(0, Math.ceil((r.totalCount ?? 0) / this.pageSize()) - 1));
      await this.loadLeads();
    }
  }

  protected filterBy(f: typeof this.filter): void {
    this.filter = f;
    this.tab.set('leads');
    this.search();
  }

  protected async syncNow(): Promise<void> {
    this.busy.set(true);
    try {
      const r = await firstValueFrom(this.api.syncNow());
      if (r.succeeded) {
        this.notice.set(null);
        this.toasts.success(
          `${r.saved} new, ${r.duplicates} already here${r.failed ? `, ${r.failed} failed` : ''}.`,
        );
      } else {
        this.notice.set({ tone: 'bad', text: r.error ?? 'The sync failed.' });
      }
      await this.reload();
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'Could not fetch the leads.') });
    } finally {
      this.busy.set(false);
    }
  }

  /** Approved templates of the chosen number; a template belongs to one number, so a new number clears the choice. */
  private async loadTemplates(channelId: string | null | undefined): Promise<void> {
    if (!channelId) {
      this.templates.set([]);
      return;
    }
    try {
      const page = await firstValueFrom(
        this.templateApi.getList({ channelId, skipCount: 0, maxResultCount: 200 }),
      );
      this.templates.set(
        (page.items ?? [])
          .filter((t) => t.status === TemplateStatus.Approved)
          .map((t) => ({ id: t.id!, name: t.name ?? '', language: t.languageCode ?? '' })),
      );
    } catch {
      this.templates.set([]);
    }
  }

  protected chooseChannel(f: IndiaMartSettingsDto, channelId: string | null): void {
    f.replyChannelId = channelId;
    f.whatsAppTemplateId = null;
    void this.loadTemplates(channelId);
  }

  protected async saveSettings(): Promise<void> {
    const f = this.form();
    if (!f) return;
    this.busy.set(true);
    try {
      const saved = await firstValueFrom(
        this.api.updateSettings({ ...f, apiKey: this.apiKey().trim() || null }),
      );
      this.apiKey.set('');
      this.settings.set(saved);
      this.form.set({ ...saved });
      this.notice.set(null);
      this.toasts.success('IndiaMART settings saved.');
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, 'Could not save the settings.') });
    } finally {
      this.busy.set(false);
    }
  }

  protected async open(l: IndiaMartLeadDto): Promise<void> {
    const d = await firstValueFrom(this.api.getLead(l.id));
    this.manualText.set(d.draftReply ?? '');
    this.notes.set(d.notes ?? '');
    this.detail.set(d);
  }

  protected async act(
    d: IndiaMartLeadDetailDto,
    what: 'approve' | 'skip' | 'retry' | 'import' | 'followup',
  ): Promise<void> {
    this.busy.set(true);
    try {
      const calls = {
        approve: () => this.api.approveReply(d.id),
        skip: () => this.api.skipReply(d.id),
        retry: () => this.api.retryReply(d.id),
        import: () => this.api.retryImport(d.id),
        followup: () => this.api.completeFollowUp(d.id),
      };
      await firstValueFrom(calls[what]());
      this.detail.set(await firstValueFrom(this.api.getLead(d.id)));
      await this.refreshLists();
    } catch (e) {
      this.toasts.error(readApiError(e, 'That did not work.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected draftLabel(source: number): string {
    return (
      [
        '',
        'Draft from your fixed text',
        'Draft written by AI',
        'AI draft replaced by your fixed text',
      ][source] ?? ''
    );
  }

  protected async regenerate(d: IndiaMartLeadDetailDto): Promise<void> {
    this.busy.set(true);
    try {
      const again = await firstValueFrom(this.api.regenerateDraft(d.id));
      this.detail.set(again);
      this.manualText.set(again.draftReply ?? '');
    } catch (e) {
      this.toasts.error(readApiError(e, 'Could not write the draft again.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async sendManual(d: IndiaMartLeadDetailDto): Promise<void> {
    this.busy.set(true);
    try {
      this.detail.set(
        await firstValueFrom(this.api.sendManualReply(d.id, { body: this.manualText() })),
      );
      await this.refreshLists();
    } catch (e) {
      this.toasts.error(readApiError(e, 'Could not send the reply.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async saveNotes(d: IndiaMartLeadDetailDto): Promise<void> {
    await firstValueFrom(this.api.updateNotes(d.id, this.notes().trim() || null));
    this.toasts.success('Notes saved.');
  }

  private async refreshLists(): Promise<void> {
    this.summary.set(await firstValueFrom(this.api.getSummary()));
    await this.loadLeads();
  }
}
