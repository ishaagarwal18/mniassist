import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '@env/environment';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import {
  LinkedInConnectionStatus,
  LinkedInLeadStatus,
  LinkedInResponseStatus,
  LinkedInService,
  type LinkedInConnectionDto,
  type LinkedInDashboardDto,
  type LinkedInJourneyDto,
  type LinkedInLeadDetailDto,
  type LinkedInLeadDto,
  type LinkedInSettingsDto,
  type LinkedInSyncOverviewDto,
  type LinkedInSyncRunDto,
  type LinkedInWebhookEventDto,
} from '@autoreach/api/linkedin/linkedin.service';
import { ArBanner, ArButton, ArCard, ArChip, ArDialog } from '@autoreach/ui';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import {
  barPercent,
  canRetry,
  connectionLabel,
  connectionTone,
  expiresIn,
  outcomeLabel,
  redirectUri,
  responseLabel,
  responseTone,
  statusLabel,
  statusTone,
  webhookUrl,
} from './linkedin.logic';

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

type Tab = 'overview' | 'leads' | 'sync' | 'settings';

/**
 * LinkedIn leads: the connection to LinkedIn, the leads that came in, what was done about each, and how the fetching is going.
 * LinkedIn is never messaged automatically. A lead is answered by email when the administrator has switched that on, otherwise a task
 * is made for a person, who can write on LinkedIn by hand.
 */
@Component({
  selector: 'ar-linkedin',
  imports: [
    ArTopbar,
    ArButton,
    ArCard,
    ArChip,
    ArBanner,
    ArDialog,
    ArGrid,
    GridModule,
    RouterLink,
    FormsModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      title="LinkedIn leads"
      subtitle="Leads from LinkedIn Lead Gen Forms, answered by email or handed to your team"
      help="Connect LinkedIn in Settings, then switch on fetching. LinkedIn is never messaged automatically."
    >
      <button ar-button variant="primary" [disabled]="busy() || !canSync()" (click)="syncNow()">
        Fetch now
      </button>
    </ar-topbar>

    <div class="li ar-scroll">
      @if (notice(); as n) {
        <ar-banner [tone]="n.tone">{{ n.text }}</ar-banner>
      }
      @if (conn(); as c) {
        @if (c.status !== connected) {
          <ar-banner tone="warn">
            LinkedIn is not connected. Leads are not being fetched. Open Settings to connect.
          </ar-banner>
        }
      }

      <div class="li__tabs" role="tablist">
        @for (t of tabs; track t.id) {
          <button role="tab" [attr.aria-selected]="tab() === t.id" (click)="open(t.id)">
            {{ t.label }}
          </button>
        }
      </div>

      @if (tab() === 'overview') {
        @if (dash(); as d) {
          <div class="li__tiles">
            <ar-card
              ><b>{{ d.total }}</b
              ><span>Leads</span></ar-card
            >
            <ar-card
              ><b>{{ d.last7Days }}</b
              ><span>New in 7 days</span></ar-card
            >
            <ar-card
              ><b>{{ d.inCrm + d.addedToOpenEnquiry }}</b
              ><span>In the CRM</span></ar-card
            >
            <ar-card
              ><b>{{ d.answered }}</b
              ><span>Emailed</span></ar-card
            >
            <ar-card
              ><b>{{ d.needPerson }}</b
              ><span>Need a person</span></ar-card
            >
            <ar-card
              ><b>{{ d.assigned }}</b
              ><span>Assigned</span></ar-card
            >
            <ar-card
              ><b>{{ d.pendingFollowUps }}</b
              ><span>Follow-ups pending</span></ar-card
            >
            <ar-card
              ><b>{{ d.failed }}</b
              ><span>Failed</span></ar-card
            >
          </div>
          <div class="li__two">
            <ar-card>
              <h3 class="li__h">Leads by campaign</h3>
              @for (c of d.byCampaign; track c.label) {
                <div class="li__bar">
                  <span>{{ c.label }}</span>
                  <i [style.width.%]="bar(c.count, maxCampaign(d))"></i>
                  <b>{{ c.count }}</b>
                </div>
              } @empty {
                <p class="li__muted">No leads yet.</p>
              }
            </ar-card>
            <ar-card>
              <h3 class="li__h">Leads by day (last 30 days)</h3>
              <div class="li__days" role="img" aria-label="Leads per day, last 30 days">
                @for (x of d.byDay; track x.label) {
                  <i
                    [style.height.%]="bar(x.count, maxDay(d))"
                    [title]="x.label + ': ' + x.count"
                  ></i>
                }
              </div>
            </ar-card>
          </div>
        }
      }

      @if (tab() === 'leads') {
        <ar-card>
          <div class="li__filters">
            <input
              type="search"
              placeholder="Search name, email, phone, company or campaign"
              aria-label="Search leads"
              [ngModel]="filter()"
              (ngModelChange)="filter.set($event)"
              (keyup.enter)="loadLeads(true)"
            />
            <select
              aria-label="Status"
              [ngModel]="statusFilter()"
              (ngModelChange)="statusFilter.set($event); loadLeads(true)"
            >
              <option [ngValue]="null">All leads</option>
              <option [ngValue]="statuses.Imported">In the CRM</option>
              <option [ngValue]="statuses.Duplicate">Added to open enquiry</option>
              <option [ngValue]="statuses.Rejected">No way to reach them</option>
              <option [ngValue]="statuses.Failed">Failed</option>
            </select>
            <select
              aria-label="Answer"
              [ngModel]="answerFilter()"
              (ngModelChange)="answerFilter.set($event); loadLeads(true)"
            >
              <option [ngValue]="null">Any answer</option>
              <option [ngValue]="answers.Started">Emailed</option>
              <option [ngValue]="answers.ManualFollowUp">Needs a person</option>
              <option [ngValue]="answers.None">Waiting</option>
            </select>
            <button ar-button variant="ghost" (click)="loadLeads(true)">Search</button>
          </div>
          <ejs-grid
            arGrid="linkedin-leads"
            [arGridTools]="false"
            arGridEmpty="No LinkedIn leads yet."
            [dataSource]="leads()"
          >
            <e-columns>
              <e-column width="140" field="creationTime" headerText="Received">
                <ng-template #template let-l>{{ when(l.creationTime) }}</ng-template>
              </e-column>
              <e-column width="160" field="name" headerText="Lead">
                <ng-template #template let-l>
                  {{ l.name || '—' }}
                  @if (l.company) {
                    <div class="li__muted">
                      {{ l.company }}{{ l.jobTitle ? ', ' + l.jobTitle : '' }}
                    </div>
                  }
                </ng-template>
              </e-column>
              <e-column width="170" field="email" headerText="Contact">
                <ng-template #template let-l>
                  {{ l.email || '' }}
                  @if (l.phone) {
                    <div class="li__muted">{{ l.phone }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="145" field="campaignName" headerText="Campaign">
                <ng-template #template let-l>
                  {{ l.campaignName || l.campaignId || '—' }}
                  @if (l.formName) {
                    <div class="li__muted">{{ l.formName }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="140" field="status" headerText="Status">
                <ng-template #template let-l>
                  <ar-chip [tone]="statusTone(l.status, l.isTest)">{{
                    statusLabel(l.status, l.isTest)
                  }}</ar-chip>
                  @if (l.error) {
                    <div class="li__error">{{ l.error }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="112" field="responseStatus" headerText="Answer">
                <ng-template #template let-l>
                  @if (!l.isTest) {
                    <ar-chip [tone]="responseTone(l.responseStatus)">{{
                      responseLabel(l.responseStatus)
                    }}</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column width="130" headerText="" [allowSorting]="false">
                <ng-template #template let-l>
                  <span class="li__actions">
                    <button ar-button variant="ghost" (click)="show(l)">Details</button>
                    @if (l.enquiryId) {
                      <a [routerLink]="['/enquiries', l.enquiryId]">Open enquiry</a>
                    }
                    @if (canRetry(l.status, l.isTest)) {
                      <button ar-button variant="ghost" [disabled]="busy()" (click)="retry(l)">
                        Try again
                      </button>
                    }
                  </span>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
          <div class="li__pager">
            <span class="li__muted">{{ total() }} leads</span>
            <button ar-button variant="ghost" [disabled]="page() === 0" (click)="turn(-1)">
              Previous
            </button>
            <button
              ar-button
              variant="ghost"
              [disabled]="(page() + 1) * pageSize >= total()"
              (click)="turn(1)"
            >
              Next
            </button>
          </div>
        </ar-card>
      }

      @if (tab() === 'sync') {
        @if (overview(); as o) {
          <div class="li__tiles">
            <ar-card
              ><b>{{ o.runsTotal }}</b
              ><span>Fetches</span></ar-card
            >
            <ar-card
              ><b>{{ o.fetchedTotal }}</b
              ><span>Leads fetched</span></ar-card
            >
            <ar-card
              ><b>{{ o.savedTotal }}</b
              ><span>New leads saved</span></ar-card
            >
            <ar-card
              ><b>{{ o.duplicatesTotal }}</b
              ><span>Already had</span></ar-card
            >
            <ar-card
              ><b>{{ o.failedImportsTotal }}</b
              ><span>Failed imports</span></ar-card
            >
            <ar-card
              ><b>{{ o.failedRuns }}</b
              ><span>Failed fetches</span></ar-card
            >
          </div>
          <ar-card>
            <p class="li__detail">
              <span>Last successful fetch: {{ when(o.lastSuccessUtc) }}.</span>
              @if (o.nextDueUtc) {
                <span>Next one due: {{ when(o.nextDueUtc) }}.</span>
              } @else {
                <span>Next one is not scheduled.</span>
              }
              @if (o.lastRun?.error; as e) {
                <span class="li__error">Last error: {{ e }}</span>
              }
            </p>
            <div class="li__row">
              <button
                ar-button
                variant="primary"
                [disabled]="busy() || !canSync()"
                (click)="syncNow()"
              >
                Fetch now
              </button>
              <label
                >Look back
                <input
                  type="number"
                  min="1"
                  max="365"
                  [ngModel]="days()"
                  (ngModelChange)="days.set($event)"
                />
                days</label
              >
              <button
                ar-button
                variant="ghost"
                [disabled]="busy() || !canSync()"
                (click)="history()"
              >
                Fetch older leads
              </button>
              <button
                ar-button
                variant="ghost"
                [disabled]="busy() || o.failedEvents === 0"
                (click)="retryEvents()"
              >
                Try {{ o.failedEvents }} failed notifications again
              </button>
            </div>
          </ar-card>
          <ar-card>
            <h3 class="li__h">Fetch history</h3>
            <div class="li__scroll">
              <table class="li__table">
                <thead>
                  <tr>
                    <th>Started</th>
                    <th>Kind</th>
                    <th>Fetched</th>
                    <th>Saved</th>
                    <th>Already had</th>
                    <th>Failed</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of runs(); track r.id) {
                    <tr>
                      <td>{{ when(r.startedUtc) }}</td>
                      <td>{{ r.kind === 1 ? 'Older leads' : 'New leads' }}</td>
                      <td>{{ r.fetched }}</td>
                      <td>{{ r.saved }}</td>
                      <td>{{ r.duplicates }}</td>
                      <td>{{ r.failed }}</td>
                      <td>
                        @if (r.succeeded) {
                          <ar-chip tone="good">Done</ar-chip>
                        } @else {
                          <ar-chip tone="bad">Failed</ar-chip>
                          <div class="li__error">{{ r.error }}</div>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="7" class="li__muted">Nothing fetched yet.</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </ar-card>
          @if (events().length > 0) {
            <ar-card>
              <h3 class="li__h">Notifications that failed</h3>
              <div class="li__scroll">
                <table class="li__table">
                  <thead>
                    <tr>
                      <th>Received</th>
                      <th>Lead</th>
                      <th>Tries</th>
                      <th>Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (e of events(); track e.id) {
                      <tr>
                        <td>{{ when(e.creationTime) }}</td>
                        <td>{{ e.leadExternalId }}</td>
                        <td>{{ e.attempts }}</td>
                        <td class="li__error">{{ e.error }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </ar-card>
          }
        }
      }

      @if (tab() === 'settings') {
        @if (conn(); as c) {
          <ar-card>
            <h3 class="li__h">Connection</h3>
            <p class="li__detail">
              <ar-chip [tone]="connectionTone(c.status)">{{ connectionLabel(c.status) }}</ar-chip>
              @if (c.accountName || c.adAccountId) {
                <span>Ad account: {{ c.accountName }} ({{ c.adAccountId }})</span>
              }
            </p>
            @if (c.status !== notConnected) {
              <p class="li__detail">
                <span>{{ expires(c.accessTokenExpiresUtc) }}</span>
                @if (c.canRenewAutomatically) {
                  <span>It renews itself.</span>
                } @else {
                  <span>It cannot renew itself: connect again before it expires.</span>
                }
                <span>Last checked: {{ when(c.lastCheckedUtc) }}</span>
              </p>
              <p class="li__detail">
                <span>Permissions granted: {{ c.grantedScopes.join(', ') || '-' }}</span>
                @if (c.missingScopes.length > 0) {
                  <span class="li__error">Missing: {{ c.missingScopes.join(', ') }}</span>
                }
              </p>
            }
            @if (c.lastError) {
              <p class="li__error">{{ c.lastError }}</p>
            }
            @if (!c.appConfigured) {
              <ar-banner tone="warn"
                >No LinkedIn application is set up on this platform yet (LinkedIn:ClientId and
                LinkedIn:ClientSecret). Connecting is not possible until it is, and LinkedIn must
                have approved Lead Sync access for it.</ar-banner
              >
            }
            <div class="li__row">
              <button
                ar-button
                variant="primary"
                [disabled]="busy() || !c.appConfigured"
                (click)="connect()"
              >
                {{ c.status === connected ? 'Connect again' : 'Connect LinkedIn' }}
              </button>
              @if (c.status !== notConnected) {
                <button ar-button variant="ghost" [disabled]="busy()" (click)="check()">
                  Check now
                </button>
                <button ar-button variant="ghost" [disabled]="busy()" (click)="disconnect()">
                  Disconnect
                </button>
              }
            </div>
            <p class="li__muted">Give LinkedIn this notification address:</p>
            <code class="li__url">{{ hook() }}</code>
            <p class="li__muted">Register this as the application's redirect address:</p>
            <code class="li__url">{{ redirect() }}</code>
          </ar-card>
        }

        @if (form(); as f) {
          <ar-card>
            <h3 class="li__h">Fetching and answering</h3>
            <div class="li__form">
              <label class="li__check"
                ><input type="checkbox" [(ngModel)]="f.syncEnabled" /> Fetch new leads
                automatically</label
              >
              <label
                >Every (minutes)
                <input type="number" min="5" max="1440" [(ngModel)]="f.syncIntervalMinutes"
              /></label>
              <label
                >Company name in the email <input [(ngModel)]="f.companyName" maxlength="200"
              /></label>
              <label class="li__check li__wide">
                <input type="checkbox" [(ngModel)]="f.autoEmailEnabled" />
                Answer each lead by email. I confirm that submitting a LinkedIn lead form covers an
                email answer to the enquiry.
              </label>
              <p class="li__muted li__wide">
                LinkedIn itself is never messaged automatically. A lead with no email address, one
                who opted out, or any lead while this is off gets a task for its owner instead, and
                you can write to them on LinkedIn yourself.
              </p>
            </div>
            <button ar-button variant="primary" [disabled]="busy()" (click)="save()">Save</button>
          </ar-card>
        }

        @if (journey(); as j) {
          <ar-card>
            <h3 class="li__h">Ready-made response</h3>
            <p class="li__muted">Steps:</p>
            <ol class="li__steps">
              @for (st of j.steps; track st) {
                <li>{{ st }}</li>
              }
            </ol>
            @if (j.automationId) {
              <p class="li__detail">
                <ar-chip [tone]="j.isActive ? 'good' : 'warn'">{{
                  j.isActive ? 'On' : 'Off'
                }}</ar-chip>
                <a [routerLink]="['/automations', j.automationId]"
                  >Open in the automation builder</a
                >
              </p>
              <button ar-button variant="ghost" [disabled]="busy()" (click)="rebuild()">
                Rebuild from settings
              </button>
            } @else {
              <p class="li__muted">
                Not made yet. It needs a connected WhatsApp number (automations are kept per
                channel).
              </p>
              <button ar-button variant="primary" [disabled]="busy()" (click)="makeJourney()">
                Make the ready-made response
              </button>
            }
          </ar-card>
        }
      }
    </div>

    @if (detail(); as d) {
      <ar-dialog
        [title]="d.name || 'LinkedIn lead'"
        width="min(720px, calc(100vw - 32px))"
        (dismiss)="detail.set(null)"
      >
        <div class="li__detail">
          <p>
            {{ d.company }}{{ d.jobTitle ? ', ' + d.jobTitle : ''
            }}{{ d.city ? ' · ' + d.city : '' }}
          </p>
          <p>{{ d.email }} {{ d.phone }}</p>
          <p class="li__muted">Campaign: {{ d.campaignName || d.campaignId || '—' }}</p>
          <p class="li__muted">Form: {{ d.formName || '—' }}</p>
          <p class="li__muted">Submitted: {{ when(d.submittedUtc) }}</p>
          <p class="li__muted">
            Came by: <span>{{ d.channel === 0 ? 'Notification' : 'Fetch' }}</span>
          </p>
          <h4 class="li__h">What they answered</h4>
          @for (a of d.answers; track a.question) {
            <p>
              <b>{{ a.question }}</b
              >: {{ a.answer }}
            </p>
          } @empty {
            <p class="li__muted">The form had no extra questions.</p>
          }
          <h4 class="li__h">What was done</h4>
          @for (r of d.replies; track $index) {
            <p>
              {{ when(r.creationTime) }}:
              <ar-chip [tone]="r.outcome === 0 ? 'good' : 'warn'">{{
                outcomeLabel(r.outcome)
              }}</ar-chip>
              {{ r.detail }}
            </p>
          } @empty {
            <p class="li__muted">Nothing yet.</p>
          }
        </div>
        <div dialogActions>
          <button ar-button variant="primary" (click)="detail.set(null)">Close</button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    .li {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--ar-space-3h);
      padding: var(--ar-space-4) var(--ar-space-6) var(--ar-space-8);
      align-content: start;
    }
    .li__tabs {
      display: flex;
      gap: var(--ar-space-1);
      border-bottom: 1px solid var(--ar-line-200);
    }
    .li__tabs button {
      padding: var(--ar-space-2) var(--ar-space-3h);
      border: 0;
      background: none;
      cursor: pointer;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      border-bottom: 2px solid transparent;
    }
    .li__tabs button[aria-selected='true'] {
      border-bottom-color: var(--ar-teal-600, currentColor);
    }
    .li__tiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: var(--ar-space-2h);
    }
    .li__tiles b {
      display: block;
      font: 600 24px var(--ar-font-sans);
    }
    .li__tiles span {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
    }
    .li__two {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
      gap: var(--ar-space-2h);
    }
    .li__bar {
      display: grid;
      grid-template-columns: minmax(80px, 1.2fr) 2fr 36px;
      gap: var(--ar-space-2);
      align-items: center;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      margin: var(--ar-space-1) 0;
    }
    .li__bar i {
      display: block;
      height: 10px;
      background: var(--ar-teal-600, #0f766e);
      border-radius: var(--ar-radius-xs);
      min-width: 2px;
    }
    .li__bar b {
      text-align: right;
    }
    .li__days {
      display: flex;
      align-items: flex-end;
      gap: var(--ar-space-0h);
      height: 90px;
    }
    .li__days i {
      flex: 1;
      background: var(--ar-teal-600, #0f766e);
      min-height: 2px;
      border-radius: 2px 2px 0 0;
    }
    .li__filters {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-2h);
    }
    .li__filters input {
      flex: 1;
      min-width: 200px;
    }
    .li__scroll {
      overflow-x: auto;
    }
    .li__table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .li__table th,
    .li__table td {
      text-align: left;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-bottom: 1px solid var(--ar-line-200);
      vertical-align: top;
    }
    .li__actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-1) var(--ar-space-2);
    }
    .li__form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--ar-space-2h) var(--ar-space-4);
      margin: var(--ar-space-2h) 0;
    }
    .li__form label {
      display: grid;
      gap: var(--ar-space-1);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .li__form .li__check {
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
    }
    .li__wide {
      grid-column: 1 / -1;
    }
    .li__row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2h);
      align-items: center;
      margin-top: var(--ar-space-2);
    }
    .li__pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: var(--ar-space-3);
      padding-top: var(--ar-space-2);
    }
    .li__muted {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
      white-space: normal;
    }
    .li__error {
      white-space: normal;
      overflow-wrap: anywhere;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-red-600);
    }
    .li__url {
      display: inline-block;
      max-width: 100%;
      overflow-wrap: anywhere;
      font: 400 var(--ar-fs-xs) var(--ar-font-mono, monospace);
    }
    .li__steps {
      margin: 0 0 var(--ar-space-2);
      padding-left: var(--ar-space-5);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .li__detail {
      display: grid;
      gap: var(--ar-space-1h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .li__h {
      margin: 0 0 var(--ar-space-2);
      font: 600 var(--ar-fs-md, 16px) var(--ar-font-sans);
    }
    @include bp.small {
      .li {
        padding: var(--ar-space-3);
      }
    }
  `,
})
export class ArLinkedIn {
  private readonly api = inject(LinkedInService);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'leads', label: 'Leads' },
    { id: 'sync', label: 'Fetching' },
    { id: 'settings', label: 'Settings' },
  ];
  protected readonly connected = LinkedInConnectionStatus.Connected;
  protected readonly notConnected = LinkedInConnectionStatus.NotConnected;
  protected readonly statuses = LinkedInLeadStatus;
  protected readonly answers = LinkedInResponseStatus;

  protected readonly tab = signal<Tab>('overview');
  protected readonly busy = signal(false);
  protected readonly notice = signal<{ tone: 'warn' | 'bad'; text: string } | null>(null);
  protected readonly conn = signal<LinkedInConnectionDto | null>(null);
  protected readonly dash = signal<LinkedInDashboardDto | null>(null);
  protected readonly leads = signal<LinkedInLeadDto[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(0);
  protected readonly pageSize = 25;
  protected readonly filter = signal('');
  protected readonly statusFilter = signal<LinkedInLeadStatus | null>(null);
  protected readonly answerFilter = signal<LinkedInResponseStatus | null>(null);
  protected readonly detail = signal<LinkedInLeadDetailDto | null>(null);
  protected readonly overview = signal<LinkedInSyncOverviewDto | null>(null);
  protected readonly runs = signal<LinkedInSyncRunDto[]>([]);
  protected readonly events = signal<LinkedInWebhookEventDto[]>([]);
  protected readonly days = signal(30);
  protected readonly form = signal<LinkedInSettingsDto | null>(null);
  protected readonly journey = signal<LinkedInJourneyDto | null>(null);

  protected readonly when = when;
  protected readonly statusLabel = statusLabel;
  protected readonly statusTone = statusTone;
  protected readonly responseLabel = responseLabel;
  protected readonly responseTone = responseTone;
  protected readonly outcomeLabel = outcomeLabel;
  protected readonly connectionLabel = connectionLabel;
  protected readonly connectionTone = connectionTone;
  protected readonly canRetry = canRetry;
  protected readonly bar = barPercent;

  constructor() {
    void this.start();
  }

  private apiBase(): string {
    return (environment.apis['AutoReach']?.url ?? environment.apis.default.url ?? '').toString();
  }

  protected hook(): string {
    return webhookUrl(this.apiBase(), window.location.origin);
  }

  protected redirect(): string {
    return redirectUri(window.location.origin);
  }

  protected canSync(): boolean {
    return this.conn()?.status === LinkedInConnectionStatus.Connected;
  }

  protected maxCampaign(d: LinkedInDashboardDto): number {
    return Math.max(0, ...d.byCampaign.map((c) => c.count));
  }

  protected maxDay(d: LinkedInDashboardDto): number {
    return Math.max(0, ...d.byDay.map((c) => c.count));
  }

  protected expires(utc: string | null | undefined): string {
    return expiresIn(utc, Date.now());
  }

  /** LinkedIn sends the browser back here with ?code and ?state after the administrator agrees (or ?error if they refuse). */
  private async start(): Promise<void> {
    const q = this.route.snapshot.queryParamMap;
    const code = q.get('code');
    const state = q.get('state');
    const error = q.get('error_description') ?? q.get('error');
    if (code || error) {
      this.tab.set('settings');
      await this.router.navigate([], { queryParams: {}, replaceUrl: true });
      if (error) {
        this.notice.set({ tone: 'bad', text: `LinkedIn did not connect: ${error}` });
      } else if (code && state) {
        await this.run(async () => {
          await firstValueFrom(
            this.api.completeConnect({ code, state, redirectUri: this.redirect() }),
          );
          this.toasts.success('LinkedIn connected.');
        }, 'LinkedIn could not be connected.');
      }
    }
    await this.reload();
  }

  private async reload(): Promise<void> {
    try {
      const [conn, settings, journey, dash] = await Promise.all([
        firstValueFrom(this.api.getConnection()),
        firstValueFrom(this.api.getSettings()),
        firstValueFrom(this.api.getJourney()),
        firstValueFrom(this.api.getDashboard()),
      ]);
      this.conn.set(conn);
      this.form.set({ ...settings });
      this.journey.set(journey);
      this.dash.set(dash);
      await this.loadLeads(false);
    } catch {
      /* the interceptor has shown the error */
    }
  }

  protected async open(t: Tab): Promise<void> {
    this.tab.set(t);
    try {
      if (t === 'overview') this.dash.set(await firstValueFrom(this.api.getDashboard()));
      if (t === 'leads') await this.loadLeads(false);
      if (t === 'sync') await this.loadSync();
    } catch {
      /* shown by the interceptor */
    }
  }

  private async loadSync(): Promise<void> {
    const [o, r, e] = await Promise.all([
      firstValueFrom(this.api.getSyncOverview()),
      firstValueFrom(this.api.getSyncRuns(0, 20)),
      firstValueFrom(this.api.getFailedEvents(0, 20)),
    ]);
    this.overview.set(o);
    this.runs.set(r.items ?? []);
    this.events.set(e.items ?? []);
  }

  protected async loadLeads(reset: boolean): Promise<void> {
    if (reset) this.page.set(0);
    const res = await firstValueFrom(
      this.api.getLeads({
        skipCount: this.page() * this.pageSize,
        maxResultCount: this.pageSize,
        filter: this.filter().trim() || undefined,
        status: this.statusFilter() ?? undefined,
        responseStatus: this.answerFilter() ?? undefined,
      }),
    );
    this.leads.set(res.items ?? []);
    this.total.set(res.totalCount ?? 0);
  }

  protected async turn(by: number): Promise<void> {
    this.page.update((p) => Math.max(0, p + by));
    await this.loadLeads(false);
  }

  protected async show(l: LinkedInLeadDto): Promise<void> {
    await this.run(
      async () => this.detail.set(await firstValueFrom(this.api.getLead(l.id))),
      'Could not open the lead.',
    );
  }

  protected async retry(l: LinkedInLeadDto): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(this.api.retryLead(l.id));
      await this.loadLeads(false);
    }, 'Could not try that lead again.');
  }

  protected async syncNow(): Promise<void> {
    await this.run(async () => {
      const r = await firstValueFrom(this.api.syncNow());
      this.report(r.succeeded, r.saved, r.duplicates, r.failed, r.error);
      await this.reload();
      if (this.tab() === 'sync') await this.loadSync();
    }, 'Could not fetch leads.');
  }

  protected async history(): Promise<void> {
    await this.run(async () => {
      const days = Math.max(1, Math.min(365, Number(this.days()) || 30));
      const r = await firstValueFrom(this.api.syncHistory(days));
      this.report(r.succeeded, r.saved, r.duplicates, r.failed, r.error);
      await this.loadSync();
    }, 'Could not fetch older leads.');
  }

  protected async retryEvents(): Promise<void> {
    await this.run(async () => {
      const left = await firstValueFrom(this.api.retryFailedEvents());
      this.toasts.success(left === 0 ? 'All notifications were handled.' : `${left} still failed.`);
      await this.loadSync();
    }, 'Could not try the notifications again.');
  }

  private report(
    ok: boolean,
    saved: number,
    dups: number,
    failed: number,
    error?: string | null,
  ): void {
    if (ok) {
      this.toasts.success(`${saved} new, ${dups} already had, ${failed} failed.`);
    } else {
      this.notice.set({
        tone: 'bad',
        text: `The fetch failed: ${error ?? 'LinkedIn did not answer.'} Nothing was lost; it will try again.`,
      });
    }
  }

  protected async connect(): Promise<void> {
    await this.run(async () => {
      const r = await firstValueFrom(this.api.startConnect(this.redirect()));
      window.location.href = r.authorizeUrl;
    }, 'Could not start the connection.');
  }

  protected async check(): Promise<void> {
    await this.run(
      async () => this.conn.set(await firstValueFrom(this.api.checkConnection())),
      'Could not check LinkedIn.',
    );
  }

  protected async disconnect(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Disconnect LinkedIn?',
      message:
        'No more leads will be fetched until you connect again. Leads already received stay.',
      confirmText: 'Disconnect',
    });
    if (!ok) return;
    await this.run(async () => {
      await firstValueFrom(this.api.disconnect());
      this.conn.set(await firstValueFrom(this.api.getConnection()));
    }, 'Could not disconnect.');
  }

  protected async save(): Promise<void> {
    const f = this.form();
    if (!f) return;
    await this.run(async () => {
      const saved = await firstValueFrom(
        this.api.updateSettings({
          syncEnabled: f.syncEnabled,
          syncIntervalMinutes: Number(f.syncIntervalMinutes) || 15,
          autoEmailEnabled: f.autoEmailEnabled,
          companyName: f.companyName,
        }),
      );
      this.form.set({ ...saved });
      this.toasts.success('LinkedIn settings saved.');
    }, 'Could not save.');
  }

  protected async makeJourney(): Promise<void> {
    await this.run(
      async () => this.journey.set(await firstValueFrom(this.api.createJourney())),
      'Could not make the response.',
    );
  }

  protected async rebuild(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Rebuild the response?',
      message:
        'The response is laid out again from the current settings. Changes made to it in Automations are replaced, and a lead that is part way through it may be stopped.',
      confirmText: 'Rebuild',
    });
    if (!ok) return;
    await this.run(
      async () => this.journey.set(await firstValueFrom(this.api.rebuildJourney())),
      'Could not rebuild.',
    );
  }

  private async run(work: () => Promise<void>, failure: string): Promise<void> {
    this.busy.set(true);
    this.notice.set(null);
    try {
      await work();
    } catch (e) {
      this.notice.set({ tone: 'bad', text: readApiError(e, failure) });
    } finally {
      this.busy.set(false);
    }
  }
}
