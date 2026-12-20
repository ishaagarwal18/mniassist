import { readError } from '@autoreach/core/util/api-error';
import { PermissionService } from '@abp/ng.core';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AI_CALL_DIRECTIONS,
  AI_CALL_OUTCOMES,
  aiCallTriggerConfig,
  isAiCallTrigger,
} from './ai-call-trigger';
import {
  DUE_MAX_DAYS,
  DUE_TRIGGER_HINT,
  defaultDueDays,
  dueDaysLabel,
  isDueDateTrigger,
  minDueDays,
  parseDueDays,
} from './due-date-trigger';

import { grantedPolicy } from '@autoreach/core/auth/permission';
import { Automation, WState, WorkflowStore } from '@autoreach/core/services/workflow.service';
import { ChannelService } from '@autoreach/core/services/channel.service';
import { PipelineDirectory } from '@autoreach/core/services/pipeline-directory.store';
import { AutomationTriggerKind } from '@autoreach/api/messaging';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton, ArChip, ArDialog, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import { ChipTone } from '@autoreach/ui/chip';
import { ConfirmService } from '@autoreach/core/ui/confirm.service';
import { ToastService } from '@autoreach/core/ui/toast.service';
import { ArContactPicker } from '@autoreach/communication';
import { PickerOption } from '@autoreach/core/services/contact-lookup.service';

const STATE_TONE: Record<WState, ChipTone> = { draft: 'neutral', active: 'good', paused: 'amber' };

/**
 * Automations (M07). The list plus activate/pause and the dry-run — the visual
 * node-graph builder is still to come, but a keyword or scheduled automation can be
 * managed and simulated from here today.
 */
@Component({
  selector: 'ar-automations',
  imports: [RouterLink, ArTopbar, ArButton, ArChip, ArDialog, ArSelect, ArContactPicker, ArState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './automations.html',
  styleUrl: './automations.scss',
})
export class ArAutomations {
  private readonly permissions = inject(PermissionService);
  private readonly toasts = inject(ToastService);
  private readonly dialogs = inject(ConfirmService);
  private readonly store = inject(WorkflowStore);
  protected readonly channels = inject(ChannelService).channels;
  protected readonly pipelines = inject(PipelineDirectory).pipelines;

  protected readonly canCreate = grantedPolicy('AutoReach.Automations.Create', this.permissions);
  protected readonly canUpdate = grantedPolicy('AutoReach.Automations.Update', this.permissions);
  protected readonly canDelete = grantedPolicy('AutoReach.Automations.Delete', this.permissions);
  protected readonly canActivate = grantedPolicy(
    'AutoReach.Automations.Activate',
    this.permissions,
  );

  protected readonly automations = this.store.automations;
  protected readonly loading = this.store.loadingAutomations;
  protected readonly busy = signal<string | null>(null);
  protected readonly sim = signal<{ id: string; steps: string[] } | null>(null);

  // ---- New automation dialog ----------------------------------------
  protected readonly TK = AutomationTriggerKind;
  protected readonly triggers = [
    { value: AutomationTriggerKind.InboundKeyword, label: 'Inbound keyword' },
    { value: AutomationTriggerKind.ButtonReply, label: 'Button reply' },
    {
      value: AutomationTriggerKind.ContactCreated,
      label: 'New contact (first message from an unknown number)',
    },
    { value: AutomationTriggerKind.AttributeChanged, label: 'Attribute changed' },
    { value: AutomationTriggerKind.EnquiryStageChanged, label: 'Enquiry stage changed' },
    { value: AutomationTriggerKind.ScheduledDate, label: 'Scheduled date' },
    { value: AutomationTriggerKind.FlowCompleted, label: 'Flow completed' },
    { value: AutomationTriggerKind.CampaignReply, label: 'Campaign reply' },
    { value: AutomationTriggerKind.SegmentEntered, label: 'Contact enters a segment (drip)' },
    { value: AutomationTriggerKind.AiCallCompleted, label: 'AI voice call completed' },
    { value: AutomationTriggerKind.AiCallNotConnected, label: 'AI voice call not answered' },
    { value: AutomationTriggerKind.InvoiceOverdue, label: 'Invoice overdue (payment reminder)' },
    {
      value: AutomationTriggerKind.ContractEnding,
      label: 'AMC contract ending (renewal reminder)',
    },
    { value: AutomationTriggerKind.ServiceVisitDue, label: 'Service visit due (visit reminder)' },
    {
      value: AutomationTriggerKind.PromiseBroken,
      label: 'Payment promise broken (escalation)',
    },
    {
      value: AutomationTriggerKind.GoogleAdsLeadReceived,
      label: 'Google Ads lead received (first response)',
    },
    {
      value: AutomationTriggerKind.LinkedInLeadReceived,
      label: 'LinkedIn lead received (first response)',
    },
  ];
  protected readonly isDueDateTrigger = isDueDateTrigger;
  protected readonly dueDaysLabel = dueDaysLabel;
  protected readonly minDueDays = minDueDays;
  protected readonly dueHint = DUE_TRIGGER_HINT;
  protected readonly dueMaxDays = DUE_MAX_DAYS;
  /** For the date triggers: how many days after the due date / before the end or visit. */
  protected readonly newDueDays = signal('7');
  protected readonly isAiCallTrigger = isAiCallTrigger;
  protected readonly callDirections = AI_CALL_DIRECTIONS;
  protected readonly callOutcomes = AI_CALL_OUTCOMES;
  protected readonly newCallDirection = signal('');
  protected readonly newCallOutcome = signal('');
  protected readonly dialogOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly newName = signal('');
  protected readonly newChannel = signal('');
  protected readonly newTrigger = signal<AutomationTriggerKind>(
    AutomationTriggerKind.InboundKeyword,
  );
  protected readonly newKeyword = signal('');
  /** For "enquiry stage changed": the pipeline and stage to wait for. Blank means any. */
  protected readonly newPipelineId = signal('');
  protected readonly newStageId = signal('');

  /** Picking a date trigger fills in its usual number of days. */
  protected pickTrigger(t: AutomationTriggerKind): void {
    this.newTrigger.set(t);
    if (isDueDateTrigger(t)) this.newDueDays.set(String(defaultDueDays(t)));
  }

  protected stagesOfNewPipeline() {
    const p = this.pipelines().find((x) => x.id === this.newPipelineId());
    return p?.stages ?? [];
  }

  protected openDialog(): void {
    this.newName.set('');
    this.newChannel.set(this.channels()[0]?.id ?? '');
    this.newTrigger.set(AutomationTriggerKind.InboundKeyword);
    this.newKeyword.set('');
    this.newPipelineId.set('');
    this.newStageId.set('');
    this.newCallDirection.set('');
    this.newCallOutcome.set('');
    this.newDueDays.set('7');
    this.error.set(null);
    this.dialogOpen.set(true);
  }

  protected async createAutomation(): Promise<void> {
    if (!this.newName().trim() || !this.newChannel()) {
      this.toasts.warning('Give the automation a name and pick a channel.', 'Automation');
      return;
    }
    if (this.newTrigger() === AutomationTriggerKind.InboundKeyword && !this.newKeyword().trim()) {
      this.toasts.warning('A keyword trigger needs at least one keyword.', 'Automation');
      return;
    }
    const dueDays = parseDueDays(this.newDueDays(), minDueDays(this.newTrigger()));
    if (isDueDateTrigger(this.newTrigger()) && dueDays === null) {
      this.toasts.warning(`Enter a whole number of days from 0 to ${DUE_MAX_DAYS}.`, 'Automation');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.store.createAutomation(
        this.newName(),
        this.newChannel(),
        this.newTrigger(),
        this.newKeyword(),
        this.newTrigger() === AutomationTriggerKind.EnquiryStageChanged
          ? {
              pipelineId: this.newPipelineId() || undefined,
              stageId: this.newStageId() || undefined,
            }
          : isAiCallTrigger(this.newTrigger())
            ? aiCallTriggerConfig(this.newTrigger(), this.newCallDirection(), this.newCallOutcome())
            : isDueDateTrigger(this.newTrigger())
              ? { days: dueDays }
              : undefined,
      );
      this.dialogOpen.set(false);
    } catch (e: unknown) {
      this.error.set(readError(e, 'The automation could not be created.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected tone(s: WState): ChipTone {
    return STATE_TONE[s];
  }
  protected pct(n: number): string {
    return `${(n * 100).toFixed(0)}%`;
  }
  protected when(iso?: string): string {
    return iso
      ? new Date(iso).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'never run';
  }

  protected async toggle(a: Automation): Promise<void> {
    this.busy.set(a.id);
    try {
      await this.store.setAutomationActive(a.id, a.state !== 'active');
    } finally {
      this.busy.set(null);
    }
  }

  // ---- Dry-run: pick the contact to run it against -----------------------------------
  protected readonly dryRunFor = signal<Automation | null>(null);
  protected readonly dryRunContact = signal<PickerOption | null>(null);

  protected simulate(a: Automation): void {
    this.dryRunContact.set(null);
    this.dryRunFor.set(a);
  }

  protected async runDryRun(): Promise<void> {
    const a = this.dryRunFor();
    const contact = this.dryRunContact();
    if (!a || !contact) return;
    this.dryRunFor.set(null);
    this.busy.set(a.id);
    try {
      this.sim.set({ id: a.id, steps: await this.store.simulate(a.id, contact.id) });
    } catch {
      this.sim.set({ id: a.id, steps: ['Could not run the simulation.'] });
    } finally {
      this.busy.set(null);
    }
  }

  protected async deleteAutomation(a: Automation): Promise<void> {
    if (
      !(await this.dialogs.delete(
        'automation',
        a.name,
        'This will permanently remove the automation and its steps.',
      ))
    ) {
      return;
    }
    this.busy.set(a.id);
    try {
      await this.store.deleteAutomation(a.id);
      this.toasts.success(`“${a.name}” deleted.`);
    } catch {
      this.toasts.error(`Could not delete “${a.name}”.`);
    } finally {
      this.busy.set(null);
    }
  }
}
