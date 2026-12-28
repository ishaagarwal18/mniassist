import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '@env/environment';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { readApiError } from '@autoreach/core/util/api-error';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { SmsChannelService, SmsTemplateStatus } from '@autoreach/api/sms/sms-channel.service';
import { TemplateService as TemplateApi, TemplateStatus } from '@autoreach/api/messaging';
import {
  GoogleAdsLeadSource,
  GoogleAdsLeadStatus,
  GoogleAdsService,
  type GoogleAdsConnectionDto,
  type GoogleAdsConnectionSecretDto,
  type GoogleAdsJourneyDto,
  type GoogleAdsLeadDto,
  type GoogleAdsSettingsDto,
} from '@autoreach/api/google-ads/google-ads.service';
import { ArBanner, ArButton, ArCard, ArChip, ArDialog } from '@autoreach/ui';
import { ArGrid } from '@autoreach/ui/grid';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import {
  canRetry,
  minuteToTime,
  qualificationLabel,
  qualificationTone,
  responseLabel,
  responseTone,
  siteSnippet,
  SUGGESTED_CALL_PURPOSE,
  SUGGESTED_CONSENT_WORDING,
  SUGGESTED_TEXTS,
  sourceLabel,
  statusLabel,
  statusTone,
  tidyList,
  timeToMinute,
  webhookUrl,
} from './google-ads.logic';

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

type Tab = 'leads' | 'connections' | 'settings';

interface ConnectionForm {
  id: string | null;
  name: string;
  source: GoogleAdsLeadSource;
  formId: string;
  campaignId: string;
  allowedOrigins: string;
  isEnabled: boolean;
}

const EMPTY_FORM: ConnectionForm = {
  id: null,
  name: '',
  source: GoogleAdsLeadSource.LeadForm,
  formId: '',
  campaignId: '',
  allowedOrigins: '',
  isEnabled: false,
};

/**
 * Google Ads leads: the lead list, the connections that bring leads in (a Google lead form or a website form), and the rules for
 * qualifying and answering them. The automatic response is off until it is switched on in Settings, and for now it answers by email only.
 */
@Component({
  selector: 'ar-google-ads',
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
      title="Google Ads leads"
      subtitle="Leads from Google Ads lead forms and website forms, answered automatically"
      help="Connect a form, then switch on the automatic response in Settings. It answers by email only for now."
    >
      <button ar-button variant="primary" [disabled]="busy()" (click)="newConnection()">
        New connection
      </button>
    </ar-topbar>

    <div class="ga ar-scroll">
      @if (notice(); as n) {
        <ar-banner [tone]="n.tone">{{ n.text }}</ar-banner>
      }

      <div class="ga__tabs" role="tablist">
        <button role="tab" [attr.aria-selected]="tab() === 'leads'" (click)="tab.set('leads')">
          Leads
        </button>
        <button
          role="tab"
          [attr.aria-selected]="tab() === 'connections'"
          (click)="tab.set('connections')"
        >
          Connections
        </button>
        <button
          role="tab"
          [attr.aria-selected]="tab() === 'settings'"
          (click)="tab.set('settings')"
        >
          Settings
        </button>
      </div>

      @if (tab() === 'leads') {
        <ar-card>
          <div class="ga__filters">
            <input
              type="search"
              placeholder="Search name, phone, email or company"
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
              <option [ngValue]="statuses.imported">In the CRM</option>
              <option [ngValue]="statuses.duplicate">Added to open enquiry</option>
              <option [ngValue]="statuses.rejected">Rejected</option>
              <option [ngValue]="statuses.failed">Failed</option>
              <option [ngValue]="statuses.received">Received</option>
            </select>
            <button ar-button variant="ghost" (click)="loadLeads(true)">Search</button>
          </div>
          <ejs-grid
            arGrid="google-ads-leads"
            [arGridTools]="false"
            arGridEmpty="No leads yet. Make a connection, paste its address into Google Ads, then use Send test data."
            [dataSource]="leads()"
          >
            <e-columns>
              <e-column width="140" field="creationTime" headerText="Received">
                <ng-template #template let-l>{{ when(l.creationTime) }}</ng-template>
              </e-column>
              <e-column width="130" field="name" headerText="Lead">
                <ng-template #template let-l>
                  {{ l.name || '—' }}
                  @if (l.company || l.city) {
                    <div class="ga__muted">
                      {{ l.company }}{{ l.company && l.city ? ' · ' : '' }}{{ l.city }}
                    </div>
                  }
                </ng-template>
              </e-column>
              <e-column width="140" field="phone" headerText="Contact">
                <ng-template #template let-l>
                  {{ l.phone || '' }}
                  @if (l.email) {
                    <div class="ga__muted">{{ l.email }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="115" field="source" headerText="Source">
                <ng-template #template let-l>
                  {{ sourceLabel(l.source) }}
                  @if (l.campaignId) {
                    <div class="ga__muted">Campaign {{ l.campaignId }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="130" field="status" headerText="Status">
                <ng-template #template let-l>
                  <ar-chip [tone]="statusTone(l.status, l.isTest)">{{
                    statusLabel(l.status, l.isTest)
                  }}</ar-chip>
                  @if (l.error) {
                    <div class="ga__error">{{ l.error }}</div>
                  }
                </ng-template>
              </e-column>
              <e-column width="112" field="qualification" headerText="Qualified">
                <ng-template #template let-l>
                  @if (!l.isTest) {
                    <span [title]="l.qualificationReasons ?? ''">
                      <ar-chip [tone]="qualificationTone(l.qualification)">{{
                        qualificationLabel(l.qualification)
                      }}</ar-chip>
                    </span>
                  }
                </ng-template>
              </e-column>
              <e-column width="112" field="responseStatus" headerText="Reply">
                <ng-template #template let-l>
                  @if (!l.isTest) {
                    <ar-chip [tone]="responseTone(l.responseStatus)">{{
                      responseLabel(l.responseStatus)
                    }}</ar-chip>
                  }
                </ng-template>
              </e-column>
              <e-column width="115" headerText="" [allowSorting]="false">
                <ng-template #template let-l>
                  <span class="ga__actions">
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
          <div class="ga__pager">
            <span class="ga__muted">{{ pageRange() }}</span>
            <button ar-button variant="ghost" [disabled]="page() === 0" (click)="turn(-1)">
              Previous
            </button>
            <button ar-button variant="ghost" [disabled]="!hasNext()" (click)="turn(1)">
              Next
            </button>
          </div>
        </ar-card>
      }

      @if (tab() === 'connections') {
        <ar-card>
          <p class="ga__muted">
            A connection is one way leads reach you. For a Google lead form, paste its address and
            key into the form's webhook box in Google Ads. For a website form, add the script to
            your page. A new connection starts switched off.
          </p>
          <div class="ga__scroll">
            <table class="ga__table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Kind</th>
                  <th>Address</th>
                  <th>Last lead</th>
                  <th>Leads</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (c of connections(); track c.id) {
                  <tr>
                    <td>{{ c.name }}</td>
                    <td>{{ sourceLabel(c.source) }}</td>
                    <td>
                      <code class="ga__url">{{ fullUrl(c) }}</code>
                      <button ar-button variant="ghost" (click)="copy(fullUrl(c))">Copy</button>
                    </td>
                    <td>
                      {{ when(c.lastDeliveryUtc) }}
                      @if (c.lastError) {
                        <div class="ga__error">{{ c.lastError }}</div>
                      }
                    </td>
                    <td>{{ c.deliveryCount }}</td>
                    <td>
                      <ar-chip [tone]="c.isEnabled ? 'good' : 'neutral'">{{
                        c.isEnabled ? 'On' : 'Off'
                      }}</ar-chip>
                    </td>
                    <td class="ga__actions">
                      <button ar-button variant="ghost" [disabled]="busy()" (click)="toggle(c)">
                        {{ c.isEnabled ? 'Switch off' : 'Switch on' }}
                      </button>
                      <button ar-button variant="ghost" (click)="edit(c)">Edit</button>
                      @if (c.source === leadForm) {
                        <button ar-button variant="ghost" [disabled]="busy()" (click)="rotate(c)">
                          New key
                        </button>
                      }
                      <button ar-button variant="ghost" [disabled]="busy()" (click)="remove(c)">
                        Delete
                      </button>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="ga__muted">No connections yet.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </ar-card>
      }

      @if (tab() === 'settings') {
        @if (form(); as f) {
          <ar-card>
            <ar-banner tone="warn"
              >The automatic response is off until you switch it on. For now it answers by email
              only: WhatsApp, SMS and calls need the wording of your lead form's consent first.
              There is no approval step once it is on.</ar-banner
            >
            <div class="ga__form">
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.autoResponseEnabled" /> Answer new leads
                automatically</label
              >
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.requirePhone" /> A lead needs a valid phone
                number to qualify</label
              >
              <label
                >Company name in the email <input [(ngModel)]="f.companyName" maxlength="200"
              /></label>
              <label
                >Cities you serve (leave empty for any)
                <input
                  [(ngModel)]="f.allowedCities"
                  maxlength="500"
                  placeholder="Pune, Mumbai"
                  (blur)="f.allowedCities = tidy(f.allowedCities)"
              /></label>
              <label
                >Words that mean not qualified
                <input
                  [(ngModel)]="f.excludedKeywords"
                  maxlength="1000"
                  placeholder="student, job"
                  (blur)="f.excludedKeywords = tidy(f.excludedKeywords)"
              /></label>
              <label
                >Quiet hours start
                <input
                  type="time"
                  [ngModel]="time(f.quietStartMinute)"
                  (ngModelChange)="f.quietStartMinute = minute($event)"
              /></label>
              <label
                >Quiet hours end
                <input
                  type="time"
                  [ngModel]="time(f.quietEndMinute)"
                  (ngModelChange)="f.quietEndMinute = minute($event)"
              /></label>
              <label
                >Minutes ahead of UTC (India is 330)
                <input type="number" min="-720" max="840" [(ngModel)]="f.utcOffsetMinutes"
              /></label>
            </div>
            <p class="ga__muted">
              A lead that arrives in quiet hours is answered when they end. Leads that do not
              qualify still become enquiries; they just get no automatic email.
            </p>
            <button ar-button variant="primary" [disabled]="busy()" (click)="saveSettings(f)">
              Save settings
            </button>
          </ar-card>

          <ar-card>
            <h3 class="ga__h">Channels the form's wording covers</h3>
            <p class="ga__muted">
              Tick only what the wording on your Google form actually says. A step is added to the
              response, and a consent is recorded, only for the channels ticked here. Change the
              wording first, then these.
            </p>
            <div class="ga__form">
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.consentEmail" /> Email</label
              >
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.consentWhatsApp" /> WhatsApp</label
              >
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.consentSms" /> SMS</label
              >
              <label class="ga__check"
                ><input type="checkbox" [(ngModel)]="f.consentCall" /> Phone calls</label
              >
              <label class="ga__wide"
                >The wording shown on the form (kept with every lead as evidence)
                <textarea rows="3" maxlength="500" [(ngModel)]="f.consentWording"></textarea>
              </label>
              <button ar-button variant="ghost" (click)="f.consentWording = suggestedConsent">
                Use the suggested wording
              </button>
              @if (f.consentWhatsApp) {
                <label
                  >WhatsApp number
                  <select [ngModel]="waChannelId()" (ngModelChange)="chooseWaChannel($event)">
                    <option [ngValue]="null">Choose a number…</option>
                    @for (c of channels(); track c.id) {
                      <option [ngValue]="c.id">{{ c.displayName }} ({{ c.displayPhone }})</option>
                    }
                  </select></label
                >
                <label
                  >WhatsApp template (variables: name, company)
                  <select [(ngModel)]="f.whatsAppTemplateId">
                    <option [ngValue]="null">None: no WhatsApp message</option>
                    @for (t of waTemplates(); track t.id) {
                      <option [ngValue]="t.id">{{ t.name }} ({{ t.language }})</option>
                    }
                  </select></label
                >
              }
              @if (f.consentSms) {
                <label
                  >SMS template (variables: name, company)
                  <select [(ngModel)]="f.smsTemplateId">
                    <option [ngValue]="null">None: no SMS</option>
                    @for (t of smsTemplates(); track t.id) {
                      <option [ngValue]="t.id">{{ t.name }}</option>
                    }
                  </select></label
                >
                <label
                  >Minutes to wait for a reply before the SMS
                  <input type="number" min="1" max="1440" [(ngModel)]="f.smsFallbackMinutes"
                /></label>
              }
              @if (f.consentCall) {
                <label class="ga__check"
                  ><input type="checkbox" [(ngModel)]="f.callEnabled" /> Place an AI call when there
                  is no reply</label
                >
                <label
                  >Minutes to wait after the SMS (or the first message) before the call
                  <input type="number" min="5" max="1440" [(ngModel)]="f.callDelayMinutes"
                /></label>
                <label class="ga__wide"
                  >What the AI agent is told (the call script)
                  <textarea rows="6" maxlength="2000" [(ngModel)]="f.callPurpose"></textarea>
                </label>
                <button ar-button variant="ghost" (click)="f.callPurpose = suggestedCallPurpose">
                  Use the suggested script
                </button>
              }
            </div>
            <p class="ga__muted">
              Calls are only placed between 09:00 and 21:00 India time, to numbers that have not
              opted out. Save, then rebuild the response below so these changes take effect.
            </p>
          </ar-card>

          <ar-card>
            <h3 class="ga__h">Wording to register for your review</h3>
            <p class="ga__muted">
              Drafts to start from. They are not sent anywhere. Have them read by whoever is
              responsible for your messaging and consent rules, then register them as templates.
            </p>
            @for (t of suggested; track t.title) {
              <p>
                <b>{{ t.title }}</b> <span class="ga__muted">{{ t.where }}</span>
              </p>
              <pre class="ga__code">{{ t.text }}</pre>
              <button ar-button variant="ghost" (click)="copy(t.text)">Copy</button>
            }
          </ar-card>

          <ar-card>
            <h3 class="ga__h">The response</h3>
            @if (journey(); as j) {
              @if (j.automationId) {
                <p>
                  <ar-chip [tone]="j.isActive ? 'good' : 'warn'">{{
                    j.isActive ? 'On' : 'Switched off'
                  }}</ar-chip>
                  {{ j.name }}. Change it in <a routerLink="/automations">Automations</a>.
                </p>
                <p class="ga__muted">
                  From these settings, the steps are: {{ j.steps.join(', ') }}.
                </p>
                <button ar-button variant="ghost" [disabled]="busy()" (click)="rebuildJourney()">
                  Rebuild the response from these settings
                </button>
                <p class="ga__muted">
                  Rebuilding replaces any changes made in Automations, and stops a lead that is part
                  way through.
                </p>
              } @else {
                <p class="ga__muted">
                  No response has been made yet. The ready-made one sends a thank-you email at once,
                  then asks your team to follow up two hours later. It needs a WhatsApp number to
                  exist, because automations are kept per number.
                </p>
                <button ar-button variant="primary" [disabled]="busy()" (click)="makeJourney()">
                  Make the ready-made response
                </button>
              }
            }
          </ar-card>
        }
      }
    </div>

    @if (dialog(); as d) {
      <ar-dialog
        [title]="d.id ? 'Edit connection' : 'New connection'"
        width="min(640px, calc(100vw - 32px))"
        (dismiss)="dialog.set(null)"
      >
        <div class="ga__form">
          <label
            >Name <input [(ngModel)]="d.name" maxlength="200" placeholder="Servo drives form"
          /></label>
          @if (!d.id) {
            <label
              >Type
              <select [(ngModel)]="d.source">
                <option [ngValue]="leadForm">Google lead form</option>
                <option [ngValue]="websiteForm">Website form</option>
              </select></label
            >
          }
          <label
            >Limit to one Google lead form ID (optional)
            <input [(ngModel)]="d.formId" maxlength="100"
          /></label>
          <label
            >Limit to one campaign ID (optional) <input [(ngModel)]="d.campaignId" maxlength="100"
          /></label>
          @if (d.source === websiteForm) {
            <label class="ga__wide"
              >Allowed website addresses, one per line (such as https://www.example.com)
              <textarea rows="3" maxlength="1000" [(ngModel)]="d.allowedOrigins"></textarea>
            </label>
          }
        </div>
        <div dialogActions>
          <button ar-button variant="ghost" (click)="dialog.set(null)">Cancel</button>
          <button
            ar-button
            variant="primary"
            [disabled]="busy() || !d.name.trim()"
            (click)="saveConnection(d)"
          >
            {{ d.id ? 'Save connection' : 'Add connection' }}
          </button>
        </div>
      </ar-dialog>
    }

    @if (shown(); as s) {
      <ar-dialog
        title="Connection ready"
        width="min(720px, calc(100vw - 32px))"
        (dismiss)="shown.set(null)"
      >
        <div class="ga__detail">
          <p><b>Address</b> (paste into {{ s.source === leadForm ? 'the form' : 'your site' }}):</p>
          <code class="ga__url">{{ fullUrl(s) }}</code>
          @if (s.secret) {
            <p>
              <b>Key</b> for Google Ads (the "Key" box of the form's webhook). It is shown only now
              and cannot be shown again:
            </p>
            <code class="ga__url">{{ s.secret }}</code>
            <button ar-button variant="ghost" (click)="copy(s.secret)">Copy the key</button>
          } @else {
            <p class="ga__muted">
              A website form has no key. It only accepts posts from the addresses you allowed.
            </p>
            <pre class="ga__code">{{ snippet(s) }}</pre>
            <button ar-button variant="ghost" (click)="copy(snippet(s))">Copy the script</button>
          }
          <p class="ga__muted">
            The connection is switched off. Switch it on once the address is in place, then use
            "Send test data" in Google Ads: a test lead appears in the list marked Test.
          </p>
        </div>
        <div dialogActions>
          <button ar-button variant="primary" (click)="shown.set(null)">Done</button>
        </div>
      </ar-dialog>
    }
  `,
  styles: `
    @use 'breakpoints' as bp;
    .ga {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--ar-space-3h);
      padding: var(--ar-space-4) var(--ar-space-6) var(--ar-space-8);
      align-content: start;
    }
    .ga__tabs {
      display: flex;
      gap: var(--ar-space-1);
      border-bottom: 1px solid var(--ar-line-200);
    }
    .ga__tabs button {
      padding: var(--ar-space-2) var(--ar-space-3h);
      border: 0;
      background: none;
      cursor: pointer;
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      border-bottom: 2px solid transparent;
    }
    .ga__tabs button[aria-selected='true'] {
      border-bottom-color: var(--ar-teal-600, currentColor);
    }
    .ga__filters {
      display: flex;
      gap: var(--ar-space-2);
      margin-bottom: var(--ar-space-2h);
    }
    .ga__filters input {
      flex: 1;
    }
    .ga__scroll {
      overflow-x: auto;
    }
    .ga__table {
      width: 100%;
      border-collapse: collapse;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .ga__table th,
    .ga__table td {
      text-align: left;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-bottom: 1px solid var(--ar-line-200);
      vertical-align: top;
    }
    .ga__actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-1) var(--ar-space-2);
    }
    .ga__form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: var(--ar-space-2h) var(--ar-space-4);
      margin: var(--ar-space-2h) 0;
    }
    .ga__form label {
      display: grid;
      gap: var(--ar-space-1);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .ga__form .ga__check {
      display: flex;
      gap: var(--ar-space-1h);
      align-items: center;
    }
    .ga__wide {
      grid-column: 1 / -1;
    }
    .ga__form textarea {
      width: 100%;
    }
    .ga__pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
      gap: var(--ar-space-3);
      padding-top: var(--ar-space-2);
    }
    .ga__muted {
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-ink-500);
      white-space: normal;
    }
    .ga__error {
      white-space: normal;
      overflow-wrap: anywhere;
      font: 400 var(--ar-fs-xs) var(--ar-font-sans);
      color: var(--ar-red-600);
    }
    .ga__url {
      display: inline-block;
      max-width: 100%;
      overflow-wrap: anywhere;
      font: 400 var(--ar-fs-xs) var(--ar-font-mono, monospace);
    }
    .ga__code {
      overflow-x: auto;
      padding: var(--ar-space-2h);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-inset);
      font: 400 var(--ar-fs-xs) var(--ar-font-mono, monospace);
    }
    .ga__detail {
      display: grid;
      gap: var(--ar-space-1h);
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
    }
    .ga__h {
      margin: 0 0 var(--ar-space-2);
      font: 600 var(--ar-fs-md, 16px) var(--ar-font-sans);
    }
    @include bp.small {
      .ga {
        padding: var(--ar-space-3) var(--ar-space-4) var(--ar-space-6);
      }
    }
  `,
})
export class ArGoogleAds {
  private readonly api = inject(GoogleAdsService);
  private readonly toasts = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly channelStore = inject(ChannelService);
  private readonly templateApi = inject(TemplateApi);
  private readonly smsApi = inject(SmsChannelService);

  protected readonly channels = this.channelStore.channels;
  protected readonly waChannelId = signal<string | null>(null);
  protected readonly waTemplates = signal<{ id: string; name: string; language: string }[]>([]);
  protected readonly smsTemplates = signal<{ id: string; name: string }[]>([]);
  protected readonly suggested = SUGGESTED_TEXTS;
  protected readonly suggestedConsent = SUGGESTED_CONSENT_WORDING;
  protected readonly suggestedCallPurpose = SUGGESTED_CALL_PURPOSE;

  protected readonly tab = signal<Tab>('leads');
  protected readonly notice = signal<{ tone: 'warn' | 'bad'; text: string } | null>(null);
  protected readonly busy = signal(false);

  protected readonly leads = signal<GoogleAdsLeadDto[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(0);
  protected readonly pageSize = 25;
  protected readonly filter = signal('');
  protected readonly statusFilter = signal<GoogleAdsLeadStatus | null>(null);
  protected readonly hasNext = computed(() => (this.page() + 1) * this.pageSize < this.total());
  protected readonly pageRange = computed(() => {
    const total = this.total();
    if (!total) return 'No leads';
    const from = this.page() * this.pageSize + 1;
    return `${from}–${Math.min(total, from + this.pageSize - 1)} of ${total}`;
  });

  protected readonly connections = signal<GoogleAdsConnectionDto[]>([]);
  protected readonly dialog = signal<ConnectionForm | null>(null);
  protected readonly shown = signal<GoogleAdsConnectionSecretDto | null>(null);

  protected readonly form = signal<GoogleAdsSettingsDto | null>(null);
  protected readonly journey = signal<GoogleAdsJourneyDto | null>(null);

  protected readonly leadForm = GoogleAdsLeadSource.LeadForm;
  protected readonly websiteForm = GoogleAdsLeadSource.WebsiteForm;
  protected readonly statuses = {
    received: GoogleAdsLeadStatus.Received,
    imported: GoogleAdsLeadStatus.Imported,
    rejected: GoogleAdsLeadStatus.Rejected,
    duplicate: GoogleAdsLeadStatus.Duplicate,
    failed: GoogleAdsLeadStatus.Failed,
  };

  protected readonly when = when;
  protected readonly sourceLabel = sourceLabel;
  protected readonly statusLabel = statusLabel;
  protected readonly statusTone = statusTone;
  protected readonly qualificationLabel = qualificationLabel;
  protected readonly qualificationTone = qualificationTone;
  protected readonly responseLabel = responseLabel;
  protected readonly responseTone = responseTone;
  protected readonly canRetry = canRetry;
  protected readonly time = minuteToTime;
  protected readonly minute = timeToMinute;
  protected readonly tidy = tidyList;

  constructor() {
    void this.reload();
  }

  private apiBase(): string {
    return (environment.apis['AutoReach']?.url ?? environment.apis.default.url ?? '').toString();
  }

  protected fullUrl(c: GoogleAdsConnectionDto): string {
    return webhookUrl(this.apiBase(), c.webhookPath);
  }

  protected snippet(c: GoogleAdsConnectionDto): string {
    return siteSnippet(this.fullUrl(c));
  }

  private async reload(): Promise<void> {
    try {
      const [connections, settings, journey] = await Promise.all([
        firstValueFrom(this.api.getConnections()),
        firstValueFrom(this.api.getSettings()),
        firstValueFrom(this.api.getJourney()),
      ]);
      this.connections.set(connections.items ?? []);
      this.form.set({ ...settings });
      this.journey.set(journey);
      void this.loadSmsTemplates();
      await this.loadLeads(false);
    } catch {
      /* the interceptor has shown the error */
    }
  }

  protected async loadLeads(reset: boolean): Promise<void> {
    if (reset) this.page.set(0);
    const res = await firstValueFrom(
      this.api.getLeads({
        skipCount: this.page() * this.pageSize,
        maxResultCount: this.pageSize,
        filter: this.filter().trim() || undefined,
        status: this.statusFilter() ?? undefined,
      }),
    );
    this.leads.set(res.items ?? []);
    this.total.set(res.totalCount ?? 0);
  }

  protected async turn(by: number): Promise<void> {
    this.page.update((p) => Math.max(0, p + by));
    await this.loadLeads(false);
  }

  protected async retry(l: GoogleAdsLeadDto): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(this.api.retryLead(l.id));
      await this.loadLeads(false);
    }, 'Could not try that lead again.');
  }

  protected newConnection(): void {
    this.tab.set('connections');
    this.dialog.set({ ...EMPTY_FORM });
  }

  protected edit(c: GoogleAdsConnectionDto): void {
    this.dialog.set({
      id: c.id,
      name: c.name,
      source: c.source,
      formId: c.formId ?? '',
      campaignId: c.campaignId ?? '',
      allowedOrigins: c.allowedOrigins ?? '',
      isEnabled: c.isEnabled,
    });
  }

  protected async saveConnection(d: ConnectionForm): Promise<void> {
    await this.run(async () => {
      const extra = {
        formId: d.formId.trim() || null,
        campaignId: d.campaignId.trim() || null,
        allowedOrigins:
          d.source === GoogleAdsLeadSource.WebsiteForm ? d.allowedOrigins.trim() || null : null,
      };
      if (d.id) {
        await firstValueFrom(
          this.api.updateConnection(d.id, {
            name: d.name.trim(),
            ...extra,
            isEnabled: d.isEnabled,
          }),
        );
      } else {
        this.shown.set(
          await firstValueFrom(
            this.api.createConnection({ name: d.name.trim(), source: d.source, ...extra }),
          ),
        );
      }

      this.dialog.set(null);
      await this.refreshConnections();
    }, 'Could not save the connection.');
  }

  protected async toggle(c: GoogleAdsConnectionDto): Promise<void> {
    await this.run(async () => {
      await firstValueFrom(
        this.api.updateConnection(c.id, {
          name: c.name,
          formId: c.formId,
          campaignId: c.campaignId,
          allowedOrigins: c.allowedOrigins,
          isEnabled: !c.isEnabled,
        }),
      );
      await this.refreshConnections();
    }, 'Could not change the connection.');
  }

  protected async rotate(c: GoogleAdsConnectionDto): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Make a new key?',
      message: `The old key for "${c.name}" stops working at once. Paste the new one into Google Ads or leads will be refused.`,
      confirmText: 'Make a new key',
    });
    if (!ok) return;

    await this.run(async () => {
      this.shown.set(await firstValueFrom(this.api.rotateSecret(c.id)));
    }, 'Could not make a new key.');
  }

  protected async remove(c: GoogleAdsConnectionDto): Promise<void> {
    if (!(await this.confirm.delete('this connection', c.name))) return;
    await this.run(async () => {
      await firstValueFrom(this.api.deleteConnection(c.id));
      await this.refreshConnections();
    }, 'Could not delete the connection.');
  }

  protected async saveSettings(f: GoogleAdsSettingsDto): Promise<void> {
    await this.run(async () => {
      const saved = await firstValueFrom(
        this.api.updateSettings({
          ...f,
          allowedCities: tidyList(f.allowedCities) || null,
          excludedKeywords: tidyList(f.excludedKeywords) || null,
          companyName: f.companyName?.trim() || null,
          utcOffsetMinutes: Number(f.utcOffsetMinutes) || 0,
        }),
      );
      this.form.set({ ...saved });
      this.toasts.success('Google Ads settings saved.');
    }, 'Could not save the settings.');
  }

  protected async chooseWaChannel(channelId: string | null): Promise<void> {
    this.waChannelId.set(channelId);
    if (!channelId) {
      this.waTemplates.set([]);
      return;
    }

    try {
      const page = await firstValueFrom(
        this.templateApi.getList({ channelId, skipCount: 0, maxResultCount: 200 }),
      );
      this.waTemplates.set(
        (page.items ?? [])
          .filter((t) => t.status === TemplateStatus.Approved)
          .map((t) => ({ id: t.id!, name: t.name ?? '', language: t.languageCode ?? '' })),
      );
    } catch {
      this.waTemplates.set([]);
    }
  }

  private async loadSmsTemplates(): Promise<void> {
    try {
      const all = await firstValueFrom(this.smsApi.getTemplates());
      this.smsTemplates.set(
        (all ?? [])
          .filter((t) => t.status === SmsTemplateStatus.Approved)
          .map((t) => ({ id: t.id, name: t.name })),
      );
    } catch {
      this.smsTemplates.set([]);
    }
  }

  protected async rebuildJourney(): Promise<void> {
    if (
      !(await this.confirm.confirm({
        title: 'Rebuild the response?',
        message:
          'The response is laid out again from the current settings. Changes made to it in Automations are replaced, and a lead that is part way through it may be stopped.',
        confirmText: 'Rebuild',
      }))
    ) {
      return;
    }

    await this.run(async () => {
      this.journey.set(await firstValueFrom(this.api.rebuildJourney()));
      this.toasts.success('The response was rebuilt.');
    }, 'Could not rebuild the response.');
  }

  protected async makeJourney(): Promise<void> {
    await this.run(async () => {
      this.journey.set(await firstValueFrom(this.api.createJourney()));
      this.toasts.success('The ready-made response is on.');
    }, 'Could not make the response.');
  }

  protected async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.toasts.success('Copied.');
    } catch {
      this.toasts.error('Could not copy. Select the text and copy it by hand.');
    }
  }

  private async refreshConnections(): Promise<void> {
    this.connections.set((await firstValueFrom(this.api.getConnections())).items ?? []);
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
