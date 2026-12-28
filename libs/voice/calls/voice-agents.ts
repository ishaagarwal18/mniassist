import { errorMessage } from '@autoreach/core/util/error-message';
import { ArLoadFailed } from '@autoreach/ui';
import { LocalizationPipe } from '@abp/ng.core';
import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton } from '@autoreach/ui/button';
import { ArChip } from '@autoreach/ui/chip';
import { ArIcon } from '@autoreach/ui/icon';
import { ArStatTile } from '@autoreach/ui/stat-tile';
import {
  SharedVoiceAgent,
  SharedVoiceAgentService,
  VoiceAgentAssignment,
  VoiceAgentChannel,
} from './shared-voice-agent.service';
import { ArVoiceFunctions } from './voice-functions';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { ArGrid } from '@autoreach/ui/grid';

/**
 * Voice agents of the workspace rather than of one number. Each is edited, tested, published and versioned in the same window as a
 * number's own agent, and answers and places AI calls on every number assigned to it. Unassigning a number, or deleting the agent,
 * puts the number back on its own agent; the history of assignments is kept.
 */
@Component({
  selector: 'ar-voice-agents',
  imports: [
    ArLoadFailed,
    FormsModule,
    DatePipe,
    LocalizationPipe,
    ArTopbar,
    ArButton,
    ArChip,
    ArIcon,
    ArStatTile,
    ArVoiceFunctions,
    ArGrid,
    GridModule,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ar-topbar
      [title]="'AutoReach::SharedAgents.Title' | abpLocalization"
      [help]="'AutoReach::SharedAgents.Help' | abpLocalization"
    >
      <a ar-button variant="primary" routerLink="/calls/ai-agents/new">+ Add agent</a>
    </ar-topbar>
    <main class="agents">
      <!-- Executive KPI Cards -->
      <section class="agents__kpis" aria-label="Voice Agents Overview">
        <ar-stat-tile
          label="Total Voice Agents"
          [value]="stats().total"
          note="Configured workspace agents"
        />
        <ar-stat-tile
          label="Published & Live"
          [value]="stats().published"
          tone="good"
          note="Actively handling calls"
        />
        <ar-stat-tile
          label="Pending Updates"
          [value]="stats().withUnpublished"
          tone="amber"
          note="Unpublished draft changes"
        />
        <ar-stat-tile
          label="Assigned Lines"
          [value]="stats().assignedNumbers"
          tone="teal"
          note="Connected inbound/outbound numbers"
        />
      </section>

      <!-- Create Agent Card -->
      <section class="agents__create-card">
        <div class="create-card__header">
          <div class="create-card__title">
            <ar-icon name="plus" class="create-card__icon" />
            <h3>Create Shared Voice Agent</h3>
          </div>
          <p class="create-card__desc">{{ 'AutoReach::SharedAgents.Intro' | abpLocalization }}</p>
        </div>

        @if (error()) {
          <div class="agents__alert" role="alert">
            <ar-icon name="alert" />
            <span>{{ error() | abpLocalization }}</span>
          </div>
        }

        <form class="create-form create" (submit)="$event.preventDefault(); create()">
          <label class="ar-field">
            <span class="ar-field__label">{{
              'AutoReach::SharedAgents.Name' | abpLocalization
            }}</span>
            <input
              class="ar-field__input"
              name="name"
              maxlength="100"
              placeholder="e.g. Inbound Support Tier 1"
              [ngModel]="newName()"
              (ngModelChange)="newName.set($event)"
              [disabled]="busy()"
            />
          </label>
          <label class="ar-field">
            <span class="ar-field__label">{{
              'AutoReach::SharedAgents.CopyFrom' | abpLocalization
            }}</span>
            <select
              class="ar-field__input"
              name="copyFrom"
              [ngModel]="copyFrom()"
              (ngModelChange)="copyFrom.set($event)"
              [disabled]="busy()"
            >
              <option value="">{{ 'AutoReach::SharedAgents.Blank' | abpLocalization }}</option>
              @for (number of channels(); track number.channelId) {
                <option [value]="number.channelId">
                  {{ number.name }} · {{ number.phoneNumber }}
                </option>
              }
            </select>
          </label>
          <div class="create-form__actions">
            <button
              ar-button
              type="submit"
              variant="primary"
              [disabled]="busy() || !newName().trim()"
            >
              {{ 'AutoReach::SharedAgents.Create' | abpLocalization }}
            </button>
          </div>
        </form>
      </section>

      <!-- Agents List -->
      <section class="agents__directory" aria-label="Configured Voice Agents">
        <div class="directory__head">
          <div class="directory__title">Configured Agents ({{ agents().length }})</div>
        </div>

        @if (loading()) {
          <div class="agents__state" role="status">
            <span>{{ 'AutoReach::VoiceAgent.Loading' | abpLocalization }}</span>
          </div>
        } @else if (!agents().length) {
          <div class="agents__state empty">
            <p>{{ 'AutoReach::SharedAgents.Empty' | abpLocalization }}</p>
          </div>
        }

        <div class="agents__grid">
          @for (agent of agents(); track agent.id) {
            <article class="agent-card">
              <header class="agent-card__header">
                <div class="agent-card__info">
                  <div class="agent-card__badge-row">
                    <span class="agent-card__type">
                      {{ 'AutoReach::VoiceAgent.Type.' + agent.type | abpLocalization }}
                    </span>
                    @if (agent.isPublished) {
                      <ar-chip tone="good" [dot]="true">{{
                        'AutoReach::SharedAgents.Published' | abpLocalization
                      }}</ar-chip>
                    } @else {
                      <ar-chip tone="neutral">{{
                        'AutoReach::SharedAgents.NotPublished' | abpLocalization
                      }}</ar-chip>
                    }
                    @if (agent.hasUnpublishedChanges) {
                      <ar-chip tone="amber">{{
                        'AutoReach::SharedAgents.Unpublished' | abpLocalization
                      }}</ar-chip>
                    }
                  </div>
                  <h2 class="agent-card__name">{{ agent.name }}</h2>
                </div>
              </header>

              <div class="agent-card__body">
                <div class="agent-card__section-label">
                  <ar-icon name="phone" class="icon-sm" />
                  <span
                    >{{ 'AutoReach::SharedAgents.Numbers' | abpLocalization }} ({{
                      agent.numbers.length
                    }})</span
                  >
                </div>

                @if (agent.numbers.length) {
                  <ul
                    class="agent-card__number-list numbers"
                    [attr.aria-label]="'AutoReach::SharedAgents.Numbers' | abpLocalization"
                  >
                    @for (number of agent.numbers; track number.channelId) {
                      <li class="number-tag">
                        <span class="number-tag__name">{{ number.name }}</span>
                        <span class="number-tag__phone" translate="no">{{
                          number.phoneNumber
                        }}</span>
                        <button
                          type="button"
                          class="number-tag__remove link"
                          [attr.aria-label]="'AutoReach::SharedAgents.Unassign' | abpLocalization"
                          [disabled]="busy()"
                          (click)="unassign(number.channelId)"
                          title="Unassign number"
                        >
                          {{ 'AutoReach::SharedAgents.Unassign' | abpLocalization }}
                        </button>
                      </li>
                    }
                  </ul>
                } @else {
                  <p class="agent-card__empty-numbers">
                    {{ 'AutoReach::SharedAgents.NoNumbers' | abpLocalization }}
                  </p>
                }

                @if (!agent.isPublished && agent.numbers.length) {
                  <div class="agent-card__warning" role="alert">
                    <ar-icon name="alert" />
                    <span>{{ 'AutoReach::SharedAgents.NotAnswering' | abpLocalization }}</span>
                  </div>
                }
              </div>

              <footer class="agent-card__footer">
                <div class="agent-card__actions">
                  <a ar-button variant="primary" [routerLink]="['/calls/ai-agents', agent.id]">
                    {{ 'AutoReach::SharedAgents.Edit' | abpLocalization }}
                  </a>
                  <label class="assign-select assign">
                    <span class="ar-sr-only">{{
                      'AutoReach::SharedAgents.AssignTo' | abpLocalization
                    }}</span>
                    <select
                      class="ar-field__input assign-select__input"
                      [attr.aria-label]="'AutoReach::SharedAgents.AssignTo' | abpLocalization"
                      [disabled]="busy()"
                      (change)="assign(agent, $any($event.target)); $any($event.target).value = ''"
                    >
                      <option value="">
                        + {{ 'AutoReach::SharedAgents.AssignTo' | abpLocalization }}
                      </option>
                      @for (number of assignable(agent); track number.channelId) {
                        <option [value]="number.channelId">
                          {{ number.name }} · {{ number.phoneNumber }}
                          @if (number.agentName) {
                            ({{ 'AutoReach::SharedAgents.MovesFrom' | abpLocalization }}
                            {{ number.agentName }})
                          }
                        </option>
                      }
                    </select>
                  </label>
                  <button ar-button type="button" variant="ghost" (click)="toggleHistory(agent.id)">
                    {{ 'AutoReach::SharedAgents.History' | abpLocalization }}
                  </button>
                  <button
                    ar-button
                    type="button"
                    variant="ghost"
                    [disabled]="busy()"
                    (click)="deleting.set(agent.id)"
                  >
                    {{ 'AutoReach::SharedAgents.Delete' | abpLocalization }}
                  </button>
                </div>

                @if (deleting() === agent.id) {
                  <div class="agent-card__confirm-delete" role="alert">
                    <span>{{ 'AutoReach::SharedAgents.ConfirmDelete' | abpLocalization }}</span>
                    <div class="confirm-actions">
                      <button
                        ar-button
                        type="button"
                        variant="danger"
                        [disabled]="busy()"
                        (click)="remove(agent.id)"
                      >
                        {{ 'AutoReach::SharedAgents.Delete' | abpLocalization }}
                      </button>
                      <button ar-button type="button" variant="ghost" (click)="deleting.set(null)">
                        {{ 'AutoReach::VoiceAgent.History.cancel' | abpLocalization }}
                      </button>
                    </div>
                  </div>
                }

                @if (historyFor() === agent.id) {
                  <div class="history agent-card__history-pane">
                    @if (loadError(); as e) {
                      <ar-load-failed [message]="e" (retry)="loadHistory(historyFor()!)" />
                    }
                    <ejs-grid
                      arGrid="voice-agent-assignment-history"
                      [dataSource]="history()"
                      [attr.aria-label]="'AutoReach::SharedAgents.History' | abpLocalization"
                    >
                      <e-columns>
                        <e-column
                          [headerText]="'AutoReach::SharedAgents.Number' | abpLocalization"
                          width="220"
                        >
                          <ng-template #template let-row>
                            <span class="font-medium">
                              {{ row.channelName }} ·
                              <span translate="no">{{ row.phoneNumber }}</span>
                            </span>
                          </ng-template>
                        </e-column>
                        <e-column
                          [headerText]="'AutoReach::SharedAgents.Assigned' | abpLocalization"
                          width="200"
                        >
                          <ng-template #template let-row>
                            <div>
                              {{ row.assignedAtUtc | date: 'medium' }}
                              <span class="text-muted"> · {{ row.assignedBy || '—' }}</span>
                            </div>
                          </ng-template>
                        </e-column>
                        <e-column
                          [headerText]="'AutoReach::SharedAgents.Ended' | abpLocalization"
                          width="200"
                        >
                          <ng-template #template let-row>
                            <div>
                              @if (row.endedAtUtc) {
                                {{ row.endedAtUtc | date: 'medium' }}
                                <span class="text-muted"> · {{ row.endedBy || '—' }}</span>
                              } @else {
                                {{ 'AutoReach::SharedAgents.Current' | abpLocalization }}
                              }
                            </div>
                          </ng-template>
                        </e-column>
                      </e-columns>
                    </ejs-grid>
                  </div>
                }
              </footer>
            </article>
          }
        </div>
      </section>

      <ar-voice-functions />
    </main>
  `,
  styles: `
    .agents {
      padding: var(--ar-space-6) var(--ar-space-8);
      display: grid;
      gap: var(--ar-space-6);
      max-width: 1440px;
      margin: 0 auto;
      width: 100%;
      box-sizing: border-box;
    }

    .agents__kpis {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--ar-space-4);
    }

    .agents__create-card {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card, 10px);
      padding: var(--ar-space-5) var(--ar-space-6);
      box-shadow: var(--ar-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.05));
    }

    .create-card__header {
      margin-bottom: var(--ar-space-4);
    }

    .create-card__title {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
    }

    .create-card__title h3 {
      font: 600 1.05rem var(--ar-font-sans);
      color: var(--ar-ink-900);
      margin: 0;
    }

    .create-card__desc {
      margin: var(--ar-space-1) 0 0;
      color: var(--ar-ink-500);
      font-size: 0.875rem;
    }

    .agents__alert {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      padding: var(--ar-space-2h) var(--ar-space-3h);
      background: var(--ar-red-100);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-chip);
      color: var(--ar-red-600);
      font-size: 0.875rem;
      margin-bottom: var(--ar-space-4);
    }

    .create-form {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-4);
      align-items: flex-end;
    }

    .create-form .ar-field {
      flex: 1 1 240px;
      min-width: 0;
    }

    .create-form__actions {
      padding-bottom: var(--ar-space-0h);
    }

    .directory__head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--ar-space-4);
    }

    .directory__title {
      font: 600 1.15rem var(--ar-font-sans);
      color: var(--ar-ink-900);
      margin: 0;
    }

    .agents__state {
      padding: var(--ar-space-8);
      text-align: center;
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card, 10px);
      color: var(--ar-ink-500);
      font-size: 0.95rem;
    }

    .agents__grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
      gap: var(--ar-space-5);
    }

    .agent-card {
      background: var(--ar-white);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-card, 10px);
      padding: var(--ar-space-5);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-4);
      box-shadow: var(--ar-shadow-card, 0 1px 3px rgba(0, 0, 0, 0.05));
      transition:
        transform 0.15s ease,
        box-shadow 0.15s ease;
    }

    .agent-card:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
      border-color: var(--ar-line-300);
    }

    .agent-card__header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--ar-space-3);
    }

    .agent-card__badge-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-1h);
      margin-bottom: var(--ar-space-1h);
    }

    .agent-card__type {
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--ar-ink-500);
      background: var(--ar-bg-100);
      padding: var(--ar-space-0h) var(--ar-space-1h);
      border-radius: var(--ar-radius-xs);
    }

    .agent-card__name {
      font: 600 1.15rem var(--ar-font-sans);
      color: var(--ar-ink-900);
      margin: 0;
      overflow-wrap: anywhere;
    }

    .agent-card__body {
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-2h);
      flex: 1;
    }

    .agent-card__section-label {
      display: flex;
      align-items: center;
      gap: var(--ar-space-1h);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ar-ink-500);
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .agent-card__number-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      gap: var(--ar-space-2);
    }

    .number-tag {
      display: inline-flex;
      align-items: center;
      gap: var(--ar-space-1h);
      background: var(--ar-bg-50);
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-chip);
      padding: var(--ar-space-1) var(--ar-space-2);
      font-size: 0.82rem;
      color: var(--ar-ink-700);
    }

    .number-tag__name {
      font-weight: 500;
    }

    .number-tag__phone {
      font-family: var(--ar-font-mono, monospace);
      font-size: 0.78rem;
      color: var(--ar-ink-500);
    }

    .number-tag__remove {
      background: transparent;
      border: none;
      font-size: 1rem;
      line-height: 1;
      padding: 0 var(--ar-space-0h);
      color: var(--ar-ink-400);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 3px;
    }

    .number-tag__remove:hover {
      background: var(--ar-red-100);
      color: var(--ar-red-600);
    }

    .agent-card__empty-numbers {
      margin: 0;
      font-size: 0.85rem;
      color: var(--ar-ink-400);
      font-style: italic;
    }

    .agent-card__warning {
      display: flex;
      align-items: center;
      gap: var(--ar-space-2);
      padding: var(--ar-space-2) var(--ar-space-3);
      background: var(--ar-red-100);
      border: 1px solid var(--ar-amber-200);
      border-radius: var(--ar-radius-chip);
      color: var(--ar-amber-600);
      font-size: 0.8rem;
    }

    .agent-card__footer {
      border-top: 1px solid var(--ar-line-200);
      padding-top: var(--ar-space-3h);
      display: flex;
      flex-direction: column;
      gap: var(--ar-space-3);
    }

    .agent-card__actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--ar-space-2);
    }

    .assign-select {
      flex: 1 1 160px;
      min-width: 0;
      margin: 0;
    }

    .assign-select__input {
      font-size: 0.82rem;
      padding: var(--ar-space-1h) var(--ar-space-2);
      height: 32px;
      border-radius: var(--ar-radius-chip);
    }

    .agent-card__confirm-delete {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: var(--ar-space-2);
      background: var(--ar-red-100);
      border: 1px solid var(--ar-red-200);
      border-radius: var(--ar-radius-chip);
      padding: var(--ar-space-2) var(--ar-space-3);
      color: var(--ar-red-600);
      font-size: 0.85rem;
    }

    .confirm-actions {
      display: flex;
      gap: var(--ar-space-1h);
    }

    .agent-card__history-pane {
      margin-top: var(--ar-space-2);
    }

    .ar-table-responsive {
      overflow-x: auto;
      border: 1px solid var(--ar-line-200);
      border-radius: var(--ar-radius-chip);
      max-height: 240px;
    }

    .ar-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.8rem;

      thead th {
        position: sticky;
        top: 0;
        background: var(--ar-bg-50);
        color: var(--ar-ink-700);
        font-weight: 600;
        text-align: start;
        padding: var(--ar-space-1h) var(--ar-space-2h);
        border-bottom: 1px solid var(--ar-line-200);
        white-space: nowrap;
        z-index: 1;
      }

      tbody td {
        padding: var(--ar-space-1h) var(--ar-space-2h);
        border-bottom: 1px solid var(--ar-line-200);
        color: var(--ar-ink-900);
      }
    }

    .font-medium {
      font-weight: 500;
    }

    .text-muted {
      color: var(--ar-ink-400);
    }

    .text-center {
      text-align: center;
    }
  `,
})
export class ArVoiceAgents implements OnInit {
  private readonly api = inject(SharedVoiceAgentService);
  private readonly router = inject(Router);
  protected readonly agents = signal<SharedVoiceAgent[]>([]);
  protected readonly channels = signal<VoiceAgentChannel[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly newName = signal('');
  protected readonly copyFrom = signal('');
  protected readonly editing = signal<string | null>(null);
  protected readonly deleting = signal<string | null>(null);
  protected readonly historyFor = signal<string | null>(null);
  protected readonly history = signal<VoiceAgentAssignment[]>([]);
  protected readonly loadError = signal<string | null>(null);

  protected readonly stats = computed(() => {
    const list = this.agents();
    const total = list.length;
    const published = list.filter((a) => a.isPublished).length;
    const withUnpublished = list.filter((a) => a.hasUnpublishedChanges).length;
    const assignedNumbers = list.reduce((sum, a) => sum + (a.numbers?.length || 0), 0);
    return { total, published, withUnpublished, assignedNumbers };
  });

  /** Numbers that could move to this agent: every number not already on it. */
  protected readonly assignable = (agent: SharedVoiceAgent) =>
    this.channels().filter((c) => c.agentId !== agent.id);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    try {
      const [agents, channels] = await Promise.all([
        firstValueFrom(this.api.list()),
        firstValueFrom(this.api.channels()),
      ]);
      this.agents.set(agents);
      this.channels.set(channels);
    } catch {
      this.error.set('AutoReach::SharedAgents.LoadFailed');
    } finally {
      this.loading.set(false);
    }
  }

  /** Runs a change, then reloads the list (assignments move numbers between agents). */
  private async change(action: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
      await this.load();
      if (this.historyFor()) await this.loadHistory(this.historyFor()!);
    } catch {
      this.error.set('AutoReach::SharedAgents.SaveFailed');
    } finally {
      this.busy.set(false);
    }
  }

  protected create(): Promise<void> {
    const name = this.newName().trim();
    if (!name) return Promise.resolve();
    return this.change(async () => {
      const agent = await firstValueFrom(this.api.create(name, this.copyFrom() || null));
      this.newName.set('');
      this.copyFrom.set('');
      void this.router.navigate(['/calls/ai-agents', agent.id]);
    });
  }

  protected assign(agent: SharedVoiceAgent, select: HTMLSelectElement): void {
    const channelId = select.value;
    if (channelId) void this.change(() => firstValueFrom(this.api.assign(agent.id, channelId)));
  }

  protected unassign(channelId: string): Promise<void> {
    return this.change(() => firstValueFrom(this.api.unassign(channelId)));
  }

  protected remove(id: string): Promise<void> {
    return this.change(async () => {
      await firstValueFrom(this.api.delete(id));
      this.deleting.set(null);
      if (this.historyFor() === id) this.historyFor.set(null);
    });
  }

  protected async toggleHistory(id: string): Promise<void> {
    if (this.historyFor() === id) {
      this.historyFor.set(null);
      return;
    }
    this.historyFor.set(id);
    await this.loadHistory(id);
  }

  protected async loadHistory(id: string): Promise<void> {
    this.loadError.set(null);
    try {
      this.history.set(await firstValueFrom(this.api.assignments(id)));
    } catch (e: unknown) {
      this.history.set([]);
      this.loadError.set(errorMessage(e, 'The agent history could not be loaded.'));
    }
  }

  protected closeEditor(): void {
    this.editing.set(null);
    void this.load();
  }
}
