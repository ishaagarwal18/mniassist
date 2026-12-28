import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { TemplateService } from '@autoreach/api/messaging/template.service';
import { TemplateCategory } from '@autoreach/api/messaging/template-category.enum';
import { TemplateStatus } from '@autoreach/api/messaging/template-status.enum';
import { ServiceTicketSettingsDto, TicketPriority } from '@autoreach/api/support';
import { ArButton, ArDialog, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { errorMessage } from '@autoreach/core/util/error-message';
import { PRIORITY_SLA_HOURS } from './ticket-logic';
import { ServiceTicketGateway } from './ticket-gateway';

/**
 * How soon each priority is promised a response, and the customer-facing page that raises a ticket without anyone signing in.
 * Both live on one screen because they are the same decision — how the workspace wants to be found and held to a time.
 */
@Component({
  selector: 'ar-ticket-settings-dialog',
  imports: [ArDialog, ArButton, ArSelect, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-dialog title="Helpdesk settings" (dismiss)="closed.emit(changed())">
      @if (loading()) {
        <ar-state [loading]="true" />
      } @else {
        <section class="ts__section">
          <h2 class="ts__h">SLA — hours to respond, by priority</h2>
          <p class="ts__hint">
            A ticket's due time is set from this the moment it is raised or its priority changes.
          </p>
          <div class="ts__grid">
            <label class="ar-field" for="ts-urgent">
              <span class="ar-field__label">Urgent</span>
              <input
                required
                min="1"
                id="ts-urgent"
                class="ar-field__input"
                type="number"
                min="1"
                max="720"
                [value]="urgentHours()"
                (input)="urgentHours.set(+$any($event.target).value)"
              />
            </label>
            <label class="ar-field" for="ts-high">
              <span class="ar-field__label">High</span>
              <input
                required
                min="1"
                id="ts-high"
                class="ar-field__input"
                type="number"
                min="1"
                max="720"
                [value]="highHours()"
                (input)="highHours.set(+$any($event.target).value)"
              />
            </label>
            <label class="ar-field" for="ts-normal">
              <span class="ar-field__label">Normal</span>
              <input
                required
                min="1"
                id="ts-normal"
                class="ar-field__input"
                type="number"
                min="1"
                max="720"
                [value]="normalHours()"
                (input)="normalHours.set(+$any($event.target).value)"
              />
            </label>
            <label class="ar-field" for="ts-low">
              <span class="ar-field__label">Low</span>
              <input
                required
                min="1"
                id="ts-low"
                class="ar-field__input"
                type="number"
                min="1"
                max="720"
                [value]="lowHours()"
                (input)="lowHours.set(+$any($event.target).value)"
              />
            </label>
          </div>
        </section>

        <section class="ts__section">
          <h2 class="ts__h">Public ticket portal</h2>
          <label class="ts__toggle">
            <input
              type="checkbox"
              [checked]="portalEnabled()"
              (change)="portalEnabled.set($any($event.target).checked)"
            />
            <span>Let customers raise a ticket themselves, with no sign-in</span>
          </label>
          @if (portalEnabled()) {
            <p class="ts__hint">
              Every ticket from this page is Normal priority and unassigned, the same as one written
              up by hand — nobody skips the queue by knowing the address.
            </p>
            @if (portalUrl(); as url) {
              <div class="ts__url">
                <input
                  class="ar-field__input ar-mono"
                  readonly
                  aria-label="Portal address"
                  [value]="url"
                  (focus)="$any($event.target).select()"
                />
                <button ar-button type="button" variant="ghost" (click)="copy(url)">
                  Copy link
                </button>
              </div>
            } @else {
              <p class="ts__hint">Its address is given once you save.</p>
            }
          }
        </section>

        <section class="ts__section">
          <h2 class="ts__h">Field visit sign-off code</h2>
          <p class="ts__hint">
            The customer confirms a finished visit with a six-digit code on WhatsApp. If they
            haven't messaged in 24 hours, WhatsApp only delivers it through an approved
            authentication template (one variable for the code, with a copy-code button).
          </p>
          <label class="ar-field" for="ts-signoff">
            <span class="ar-field__label"
              >Authentication template <span class="ar-field__opt">optional</span></span
            >
            <select
              id="ts-signoff"
              class="ar-field__input"
              [value]="signOffTemplateId()"
              (change)="signOffTemplateId.set($any($event.target).value)"
            >
              <option value="">None: only inside the 24-hour window</option>
              @for (t of authTemplates(); track t.id) {
                <option [value]="t.id">{{ t.name }} ({{ t.lang }})</option>
              }
            </select>
          </label>
          @if (authTemplates().length === 0) {
            <p class="ts__hint">
              No approved authentication templates yet. Create one under Templates (category:
              Authentication) and it appears here once Meta approves it.
            </p>
          }
        </section>

        <section class="ts__section">
          <h2 class="ts__h">Breakdown confirmation</h2>
          <p class="ts__hint">
            When a customer reports a breakdown from a machine's QR sticker, they get the ticket
            reference on WhatsApp. Outside the 24-hour window that needs an approved utility
            template with three body values: the customer's name, the ticket reference and the
            machine.
          </p>
          <label class="ar-field" for="ts-breakdown">
            <span class="ar-field__label"
              >Utility template <span class="ar-field__opt">optional</span></span
            >
            <select
              id="ts-breakdown"
              class="ar-field__input"
              [value]="breakdownTemplateId()"
              (change)="breakdownTemplateId.set($any($event.target).value)"
            >
              <option value="">None: only inside the 24-hour window</option>
              @for (t of utilityTemplates(); track t.id) {
                <option [value]="t.id" translate="no">{{ t.name }} ({{ t.lang }})</option>
              }
            </select>
          </label>
        </section>

        @if (notice(); as msg) {
          <p class="ts__ok" role="status">{{ msg }}</p>
        }
        @if (error(); as msg) {
          <p class="ts__err" role="alert">{{ msg }}</p>
        }
      }

      <div dialogActions>
        <button ar-button type="button" variant="ghost" (click)="closed.emit(changed())">
          Close
        </button>
        <button
          ar-button
          type="button"
          variant="primary"
          [disabled]="loading() || saving() || !hoursValid()"
          (click)="save()"
        >
          {{ saving() ? 'Saving…' : 'Save' }}
        </button>
      </div>
    </ar-dialog>
  `,
  styles: `
    @use 'breakpoints' as bp;
    .ts__hint {
      margin: 0;
      font: 400 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-400);
    }
    .ts__section {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2);
    }
    .ts__h {
      margin: 0;
      font: 600 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-900);
    }
    .ts__grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--ar-space-2h);
    }
    .ts__toggle {
      display: flex;
      align-items: flex-start;
      gap: var(--ar-space-2h);
      font: 500 var(--ar-fs-sm) var(--ar-font-sans);
      color: var(--ar-ink-800);
      cursor: pointer;
    }
    .ts__toggle input {
      margin-top: var(--ar-space-0h);
      width: 16px;
      height: 16px;
      flex: none;
    }
    .ts__url {
      display: flex;
      gap: var(--ar-space-2);
    }
    .ts__url .ar-field__input {
      flex: 1;
    }
    .ts__ok {
      margin: 0;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      background: var(--ar-teal-100);
      color: var(--ar-teal-700);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
    }
    .ts__err {
      margin: 0;
      padding: var(--ar-space-2) var(--ar-space-2h);
      border-radius: var(--ar-radius-control);
      background: var(--ar-red-100);
      color: var(--ar-red-600);
      font: 500 var(--ar-fs-xs) var(--ar-font-sans);
    }

    @include bp.phone {
      .ts__grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
  `,
})
export class ArTicketSettingsDialog {
  private readonly api = inject(ServiceTicketGateway).api;

  /** Emitted on close: true if anything was saved, so the page behind can refresh the promise it shows for a new ticket. */
  readonly closed = output<boolean>();

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly changed = signal(false);

  protected readonly urgentHours = signal(PRIORITY_SLA_HOURS[TicketPriority.Urgent]);
  protected readonly highHours = signal(PRIORITY_SLA_HOURS[TicketPriority.High]);
  protected readonly normalHours = signal(PRIORITY_SLA_HOURS[TicketPriority.Normal]);
  protected readonly lowHours = signal(PRIORITY_SLA_HOURS[TicketPriority.Low]);
  protected readonly portalEnabled = signal(false);
  protected readonly portalUrl = signal<string | null>(null);
  protected readonly signOffTemplateId = signal('');
  protected readonly breakdownTemplateId = signal('');
  protected readonly utilityTemplates = signal<{ id: string; name: string; lang: string }[]>([]);
  protected readonly authTemplates = signal<{ id: string; name: string; lang: string }[]>([]);
  private readonly templatesApi = inject(TemplateService);

  protected readonly hoursValid = () =>
    [this.urgentHours(), this.highHours(), this.normalHours(), this.lowHours()].every(
      (h) => Number.isInteger(h) && h >= 1 && h <= 720,
    );

  constructor() {
    void this.load();
    void this.loadTemplates();
  }

  private async loadTemplates(): Promise<void> {
    try {
      const list = await firstValueFrom(
        this.templatesApi.getList({
          status: TemplateStatus.Approved,
          category: TemplateCategory.Authentication,
          maxResultCount: 200,
        }),
      );
      this.authTemplates.set(
        (list.items ?? []).map((t) => ({
          id: t.id!,
          name: t.name ?? 'Template',
          lang: t.languageCode ?? '',
        })),
      );
      const utility = await firstValueFrom(
        this.templatesApi.getList({
          status: TemplateStatus.Approved,
          category: TemplateCategory.Utility,
          maxResultCount: 200,
        }),
      );
      this.utilityTemplates.set(
        (utility.items ?? []).map((t) => ({
          id: t.id!,
          name: t.name ?? 'Template',
          lang: t.languageCode ?? '',
        })),
      );
    } catch {
      // The picker stays empty; the rest of the settings still work.
    }
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.apply(await firstValueFrom(this.api.getSettings()));
      this.error.set(null);
    } catch (e: unknown) {
      this.error.set(errorMessage(e, 'These settings could not be loaded.'));
    } finally {
      this.loading.set(false);
    }
  }

  private apply(s: ServiceTicketSettingsDto): void {
    this.urgentHours.set(s.urgentHours);
    this.highHours.set(s.highHours);
    this.normalHours.set(s.normalHours);
    this.lowHours.set(s.lowHours);
    this.portalEnabled.set(s.portalEnabled);
    this.portalUrl.set(s.portalUrl ?? null);
    this.signOffTemplateId.set(s.signOffTemplateId ?? '');
    this.breakdownTemplateId.set(s.breakdownTemplateId ?? '');
  }

  protected async save(): Promise<void> {
    if (this.saving() || !this.hoursValid()) return;
    this.saving.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      this.apply(
        await firstValueFrom(
          this.api.setSettings({
            urgentHours: this.urgentHours(),
            highHours: this.highHours(),
            normalHours: this.normalHours(),
            lowHours: this.lowHours(),
            portalEnabled: this.portalEnabled(),
            signOffTemplateId: this.signOffTemplateId() || null,
            breakdownTemplateId: this.breakdownTemplateId() || null,
          }),
        ),
      );
      this.changed.set(true);
      this.notice.set('Saved.');
    } catch (e: unknown) {
      this.error.set(errorMessage(e, 'These settings could not be saved.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.notice.set('Link copied.');
    } catch {
      this.error.set('Copying was blocked by the browser. Select the text and copy it.');
    }
  }
}
