import { readError } from '@autoreach/core/util/api-error';
import { PlanService } from '@autoreach/core/services/plan.service';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LanguageService } from '@autoreach/core/i18n/language.service';
import { SmsChannelService, SmsTemplateStatus } from '@autoreach/api/sms/sms-channel.service';
import { FlowService } from '@autoreach/api/flows/flow.service';
import { FlowState } from '@autoreach/api/messaging/flow-state.enum';
import {
  AI_CALL_DIRECTIONS,
  AI_CALL_OUTCOMES,
  AiCallTriggerConfig,
  aiCallTriggerConfig,
  isAiCallTrigger,
} from './ai-call-trigger';
import {
  DUE_MAX_DAYS,
  DUE_TRIGGER_HINT,
  dueCallVariables,
  dueDaysLabel,
  isDueDateTrigger,
  minDueDays,
  parseDueDays,
  readDueDays,
} from './due-date-trigger';

import {
  BuilderStep,
  GraphAnchors,
  anchorsOf,
  appendStep,
  graphToSteps,
  isBranching,
  moveStep,
  nextLocalId,
  removeStep,
  setRejoin as setRejoinIn,
  stepsToGraph,
  updateStep,
} from '@autoreach/core/models/automation-graph';
import {
  CanvasNode,
  Port,
  connect,
  connectProblem,
  disconnect,
  fromDtos,
  isFixed,
  linkOf,
  needsLayout,
  placeNew,
  portsOf,
  removeNode,
  restoreStructure,
  tidy,
  toDtos,
  toNodeDtos,
  unreachable,
} from '@autoreach/core/models/automation-canvas';
import { layoutFlowMap } from '@autoreach/core/models/automation-flow-map';
import { ArAutomationCanvas, CanvasCard, PaletteItem } from './automation-canvas';
import { OpsService } from '@autoreach/core/services/ops.service';
import { PipelineDirectory } from '@autoreach/core/services/pipeline-directory.store';
import { TemplateService } from '@autoreach/core/services/template.service';
import { WorkflowStore } from '@autoreach/core/services/workflow.service';
import { WorkspaceStore } from '@autoreach/core/services/workspace.store';
import { AutomationNodeKind, AutomationTriggerKind } from '@autoreach/api/messaging';
import { ArTopbar } from '@autoreach/layout/topbar';
import { ArButton, ArChip, ArIcon, ArState } from '@autoreach/ui';
import { ArSelect } from '@autoreach/ui/select';
import {
  MAX_BUTTON_TITLE,
  MAX_BUTTONS,
  ReplyButton,
  buttonId,
  buttonProblems,
} from './automation-buttons';
import { IconName } from '@autoreach/ui/icon';

/** The host switch each channel-bound step needs; a step not listed works on any channel. */
const STEP_SWITCH: Partial<Record<AutomationNodeKind, string>> = {
  [AutomationNodeKind.SendSessionMessage]: 'WhatsApp',
  [AutomationNodeKind.SendTemplate]: 'WhatsApp',
  [AutomationNodeKind.WaitForReply]: 'WhatsApp',
  [AutomationNodeKind.StartFlow]: 'WhatsApp',
  [AutomationNodeKind.SendEmail]: 'Email',
  [AutomationNodeKind.SendSms]: 'Sms',
  [AutomationNodeKind.AiCall]: 'VoiceAiAgents',
};

const KIND_META: Record<
  AutomationNodeKind,
  { label: string; icon: IconName; blurb: string; addable: boolean }
> = {
  [AutomationNodeKind.Trigger]: {
    label: 'Trigger',
    icon: 'automation',
    blurb: 'Starts the automation',
    addable: false,
  },
  [AutomationNodeKind.SendSessionMessage]: {
    label: 'Send a message',
    icon: 'send',
    blurb: 'Free-form, inside the window',
    addable: true,
  },
  [AutomationNodeKind.SendTemplate]: {
    label: 'Send a template',
    icon: 'template',
    blurb: 'An approved template',
    addable: true,
  },
  [AutomationNodeKind.Wait]: {
    label: 'Wait',
    icon: 'clock',
    blurb: 'Pause before the next step',
    addable: true,
  },
  [AutomationNodeKind.Condition]: {
    label: 'If…',
    icon: 'filter',
    blurb: 'Branch on the contact',
    addable: true,
  },
  [AutomationNodeKind.AssignAgent]: {
    label: 'Assign to an agent',
    icon: 'user',
    blurb: 'Hand the conversation over',
    addable: true,
  },
  [AutomationNodeKind.UpdateAttribute]: {
    label: 'Set an attribute',
    icon: 'contacts',
    blurb: 'Tag or update the contact',
    addable: true,
  },
  [AutomationNodeKind.CreateEnquiry]: {
    label: 'Create an enquiry',
    icon: 'enquiry',
    blurb: 'Open a pipeline card',
    addable: true,
  },
  [AutomationNodeKind.Webhook]: {
    label: 'Call a webhook',
    icon: 'link',
    blurb: 'Notify one of your endpoints',
    addable: true,
  },
  [AutomationNodeKind.StartFlow]: {
    label: 'Start a flow',
    icon: 'flow',
    blurb: 'Send an in-chat form',
    addable: true,
  },
  [AutomationNodeKind.WaitForReply]: {
    label: 'Wait for a reply',
    icon: 'clock',
    blurb: 'Branch on whether they respond',
    addable: true,
  },
  [AutomationNodeKind.AiCall]: {
    label: 'AI voice call',
    icon: 'phone',
    blurb: 'The AI agent calls, then branch on the result',
    addable: true,
  },
  [AutomationNodeKind.SendEmail]: {
    label: 'Send an email',
    icon: 'mail',
    blurb: 'Email the contact',
    addable: true,
  },
  [AutomationNodeKind.SendSms]: {
    label: 'Send an SMS',
    icon: 'send',
    blurb: 'An approved (DLT) SMS template',
    addable: true,
  },
  [AutomationNodeKind.CreateTask]: {
    label: 'Create a task',
    icon: 'check',
    blurb: 'A follow-up for a colleague',
    addable: true,
  },
  [AutomationNodeKind.End]: {
    label: 'End',
    icon: 'check',
    blurb: 'The journey stops',
    addable: false,
  },
};

/** The fields AutomationEngine.ResolveField can read — anything else evaluates to nothing. */
const CONDITION_FIELDS: { value: string; label: string }[] = [
  { value: 'contact.name', label: 'Name' },
  { value: 'contact.company', label: 'Company' },
  { value: 'contact.city', label: 'City' },
  { value: 'contact.state', label: 'State' },
  { value: 'contact.role', label: 'Role' },
  { value: 'contact.language', label: 'Language' },
  { value: 'contact.consentScope', label: 'Consent' },
  { value: 'contact.suppression', label: 'Suppression' },
  // The journey's AI call (the one that started it, or its AI voice call step). AutomationEngine.ResolveCallFieldAsync.
  { value: 'call.answered', label: 'AI call: answered (true/false)' },
  { value: 'call.goal', label: 'AI call: goal met (true/false)' },
  { value: 'call.sentiment', label: 'AI call: sentiment' },
  { value: 'call.summary', label: 'AI call: summary' },
  { value: 'call.endreason', label: 'AI call: end reason' },
  { value: 'call.duration', label: 'AI call: length in seconds' },
  { value: 'call.handoff', label: 'AI call: asked for a person (none / taken / missed)' },
  // The invoice, contract or visit that started a date trigger's journey, as it is now. DueDetails.Read on the API.
  { value: 'due.number', label: 'Due record: invoice or contract number' },
  { value: 'due.amount', label: 'Due record: amount due (invoices)' },
  { value: 'due.date', label: 'Due record: due, end or visit date' },
  { value: 'due.days', label: 'Due record: days overdue or days left' },
  { value: 'due.equipment', label: 'Due record: equipment (contracts and visits)' },
];
const CUSTOM_ATTRIBUTE = 'attr.';
/** An after-call analysis field of the journey's AI call, by its key. */
const CALL_FIELD = 'call.field.';
const KEYED_PREFIXES = [CUSTOM_ATTRIBUTE, CALL_FIELD];
const keyedPrefix = (field: string): string | undefined =>
  KEYED_PREFIXES.find((p) => field.toLowerCase().startsWith(p));

/** The operators AutomationEngine.Compare evaluates. */
const OPERATORS: { value: string; label: string; needsValue: boolean }[] = [
  { value: 'equals', label: 'is', needsValue: true },
  { value: 'notEquals', label: 'is not', needsValue: true },
  { value: 'contains', label: 'contains', needsValue: true },
  { value: 'isNotEmpty', label: 'is filled in', needsValue: false },
  { value: 'isEmpty', label: 'is empty', needsValue: false },
  { value: 'greaterThan', label: 'is greater than', needsValue: true },
  { value: 'lessThan', label: 'is less than', needsValue: true },
];

type WaitUnit = 'minutes' | 'hours' | 'days';
const UNIT_MINUTES: Record<WaitUnit, number> = { minutes: 1, hours: 60, days: 1440 };

type Mode = 'list' | 'canvas';
const MODE_KEY = 'ar.automationBuilder.mode';
const UNDO_DEPTH = 50;

/**
 * The automation builder (M07-2), two ways round. The step list reads top to bottom: two steps branch — an "If…" and a
 * "Wait for a reply" — and each carries an "Otherwise" list of its own; see <c>automation-graph.ts</c> for exactly what
 * shape that allows. The canvas draws the same automation as boxes and arrows and edits any shape the engine can run,
 * short of a loop; see <c>automation-canvas.ts</c>. Switching from the canvas to the list is only offered when the graph
 * fits the list, so neither view ever rewrites the other's work into something different.
 */
@Component({
  selector: 'ar-automation-builder',
  imports: [
    RouterLink,
    NgTemplateOutlet,
    ArTopbar,
    ArButton,
    ArChip,
    ArIcon,
    ArAutomationCanvas,
    ArSelect,
    ArState,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './automation-builder.html',
  styleUrl: './automation-builder.scss',
})
export class ArAutomationBuilder {
  private readonly store = inject(WorkflowStore);
  private readonly templates = inject(TemplateService);
  private readonly members = inject(WorkspaceStore).members;
  private readonly webhooks = inject(OpsService).webhooks;
  private readonly route = inject(ActivatedRoute);
  private readonly sms = inject(SmsChannelService);
  private readonly plan = inject(PlanService);
  private readonly i18n = inject(LanguageService);
  private readonly flowsApi = inject(FlowService);
  protected readonly pipelines = inject(PipelineDirectory).pipelines;

  protected readonly TK = AutomationTriggerKind;
  protected readonly NK = AutomationNodeKind;
  protected readonly kindMeta = KIND_META;

  /**
   * Whether a step that sends on a channel can still be added: the host's switch for that channel is on. Steps already in an
   * automation stay as they are and are skipped (and recorded) when they run, so nothing is lost by a switch.
   */
  private stepOn(kind: AutomationNodeKind): boolean {
    const name = STEP_SWITCH[kind];
    return !name || !this.plan.isSwitchedOff(name);
  }
  protected readonly conditionFields = CONDITION_FIELDS;
  protected readonly operators = OPERATORS;
  protected readonly units: WaitUnit[] = ['minutes', 'hours', 'days'];
  protected readonly addableKinds = Object.entries(KIND_META)
    .filter(([k, m]) => m.addable && this.stepOn(Number(k) as AutomationNodeKind))
    .map(([k, m]) => ({ kind: Number(k) as AutomationNodeKind, ...m }));

  protected readonly templateOptions = computed(() =>
    this.templates.all().map((t) => ({ id: t.id, name: t.name })),
  );
  protected readonly agentOptions = computed(() =>
    this.members()
      .filter((m) => m.isActive)
      .map((m) => ({ id: m.userId, name: m.name || m.userName })),
  );
  protected readonly webhookOptions = computed(() =>
    this.webhooks()
      .filter((w) => w.enabled)
      .map((w) => ({ id: w.id, name: w.description || w.url })),
  );

  protected readonly automationId = signal('');
  protected readonly name = signal('');
  protected readonly channelId = signal('');
  protected readonly trigger = signal<AutomationTriggerKind>(AutomationTriggerKind.InboundKeyword);
  protected readonly keywords = signal('');
  /** The trigger config as loaded, kept so a trigger this screen cannot edit is saved back as it was. */
  private rawTriggerConfig = '{}';
  protected readonly stagePipelineId = signal('');
  protected readonly stageId = signal('');
  protected readonly isAiCallTrigger = isAiCallTrigger;
  protected readonly callDirections = AI_CALL_DIRECTIONS;
  protected readonly callOutcomes = AI_CALL_OUTCOMES;
  protected readonly callDirection = signal('');
  protected readonly callOutcome = signal('');
  protected readonly isDueDateTrigger = isDueDateTrigger;
  protected readonly dueDaysLabel = dueDaysLabel;
  protected readonly minDueDays = minDueDays;
  protected readonly dueCallVariables = dueCallVariables;
  protected readonly dueHint = DUE_TRIGGER_HINT;
  protected readonly dueMaxDays = DUE_MAX_DAYS;
  /** {{name}}, as typed in a reason or the agent's instructions. */
  protected placeholder(name: string): string {
    return `{{${name}}}`;
  }
  /** A date trigger's number of days, as typed. */
  protected readonly dueDays = signal('7');
  /** An Invoice overdue schedule that starts only for the customers and invoices assigned to it. */
  protected readonly assignedOnly = signal(false);

  protected stagesOfPipeline() {
    return this.pipelines().find((p) => p.id === this.stagePipelineId())?.stages ?? [];
  }
  protected readonly steps = signal<BuilderStep[]>([]);

  /** Set when the stored graph has a shape the list cannot show — saving from the list is then blocked. */
  protected readonly notRepresentable = signal<string | null>(null);

  // ---- The canvas ------------------------------------------------------------------------------------------

  protected readonly mode = signal<Mode>('list');
  /** The graph as the canvas edits it. Only current while {@link mode} is 'canvas'; the list is current otherwise. */
  protected readonly nodes = signal<CanvasNode[]>([]);
  protected readonly selectedId = signal<string | null>(null);
  /** Why the view could not be switched, or something the canvas refused to do. */
  protected readonly notice = signal<string | null>(null);
  private readonly history = signal<CanvasNode[][]>([]);
  protected readonly canUndo = computed(() => this.history().length > 0);
  /** The trigger and End of the stored graph, kept so the list saves them back rather than inventing new ones. */
  private anchors: GraphAnchors = {};
  private readonly canvas = viewChild(ArAutomationCanvas);

  protected readonly palette: PaletteItem[] = Object.entries(KIND_META)
    .filter(([k, m]) => m.addable && this.stepOn(Number(k) as AutomationNodeKind))
    .map(([k, m]) => ({ kind: Number(k) as AutomationNodeKind, label: m.label, icon: m.icon }));

  protected readonly selectedNode = computed(
    () => this.nodes().find((n) => n.id === this.selectedId()) ?? null,
  );

  /** The selected canvas node as the step shape the config forms read, so one set of forms serves both views. */
  protected readonly selectedStep = computed<BuilderStep | null>(() => {
    const n = this.selectedNode();
    return n && !isFixed(n.kind) ? { localId: n.id, kind: n.kind, config: n.config } : null;
  });

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Which list's "add a step" menu is open: 'root', or the id of the step that owns the branch. */
  protected readonly addMenu = signal<string | null>(null);

  /** Everything that would make the saved automation do nothing, in reading order. */
  protected readonly issues = computed(() => this.collectIssues(this.steps(), ''));

  /** The workspace's SMS templates, for the "Send an SMS" step; empty when no SMS account is set up. */
  protected readonly smsTemplates = signal<
    { id: string; name: string; approved: boolean; variables: string[] }[]
  >([]);

  /** Contact fields an email, SMS or task can fill in, written as {contact.name}. */
  protected readonly fillFields = [
    'contact.name',
    'contact.company',
    'contact.city',
    'due.number',
    'due.amount',
    'due.date',
  ];

  /** Published WhatsApp Flows, for the "Start a flow" step. */
  protected readonly flowOptions = signal<{ id: string; name: string }[]>([]);

  private async loadFlows(): Promise<void> {
    try {
      const page = await firstValueFrom(
        this.flowsApi.getList({ state: FlowState.Published, maxResultCount: 100 }),
      );
      this.flowOptions.set((page.items ?? []).map((f) => ({ id: f.id!, name: f.name ?? '' })));
    } catch {
      // No flows permission or none yet: the step's list stays empty and says so.
    }
  }

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.automationId.set(id);
    void this.load(id);
    void this.loadSmsTemplates();
    void this.loadFlows();
  }

  private async loadSmsTemplates(): Promise<void> {
    try {
      const list = await firstValueFrom(this.sms.getTemplates(), { defaultValue: [] });
      this.smsTemplates.set(
        list.map((t) => ({
          id: t.id,
          name: t.name,
          approved: t.status === SmsTemplateStatus.Approved,
          variables: [...(t.variableNames ?? [])],
        })),
      );
    } catch {
      // No SMS account yet: the step's list stays empty and says so.
    }
  }

  protected smsVariables(step: BuilderStep): string[] {
    return (
      this.smsTemplates().find((t) => t.id === this.cfg(step, 'smsTemplateId'))?.variables ?? []
    );
  }

  protected smsParameter(step: BuilderStep, i: number): string {
    const v = step.config['parameters'];
    return Array.isArray(v) && v[i] != null ? String(v[i]) : '';
  }

  /** The engine reads config.parameters as a list in the template's variable order. */
  protected setSmsParameter(step: BuilderStep, i: number, value: string): void {
    const count = this.smsVariables(step).length;
    const list = Array.from({ length: count }, (_, k) =>
      k === i ? value : this.smsParameter(step, k),
    );
    this.patch(step.localId, (s) => ({ ...s, config: { ...s.config, parameters: list } }));
  }

  protected brace(field: string): string {
    return `{${field}}`;
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    try {
      const dto = await this.store.loadAutomation(id);
      this.name.set(dto.name ?? '');
      this.channelId.set(dto.channelId ?? '');
      this.trigger.set(dto.trigger ?? AutomationTriggerKind.InboundKeyword);
      try {
        this.rawTriggerConfig = dto.triggerConfigJson || '{}';
        const tc = JSON.parse(this.rawTriggerConfig) as {
          keywords?: string[];
          pipelineId?: string;
          stageId?: string;
        } & AiCallTriggerConfig;
        this.keywords.set((tc.keywords ?? []).join(', '));
        this.stagePipelineId.set(tc.pipelineId ?? '');
        this.stageId.set(tc.stageId ?? '');
        this.callDirection.set(tc.direction ?? '');
        this.callOutcome.set(tc.outcome ?? '');
        this.dueDays.set(String(readDueDays(this.trigger(), this.rawTriggerConfig)));
        this.assignedOnly.set((tc as { assignedOnly?: unknown }).assignedOnly === true);
      } catch {
        this.keywords.set('');
      }

      const stored = dto.nodes ?? [];
      const parsed = graphToSteps(stored);
      this.steps.set(parsed.steps);
      this.notRepresentable.set(
        parsed.representable ? null : (parsed.reason ?? 'an unsupported shape'),
      );
      this.anchors = anchorsOf(stored);

      // A graph the list cannot show opens on the canvas, where it can be edited; otherwise the last view used.
      if (!parsed.representable || this.preferredMode() === 'canvas') {
        this.openCanvas(fromDtos(stored));
      }
    } finally {
      this.loading.set(false);
    }
  }

  // ---- Reading a step's config ---------------------------------------------

  protected cfg(step: BuilderStep, key: string): string {
    const v = step.config[key];
    return v == null ? '' : String(v);
  }

  private num(step: BuilderStep, key: string): number | undefined {
    const v = Number(step.config[key]);
    return Number.isFinite(v) && v > 0 ? v : undefined;
  }

  protected isBranching = isBranching;

  protected meta(kind: AutomationNodeKind) {
    return KIND_META[kind];
  }

  protected label(kind: AutomationNodeKind): string {
    return KIND_META[kind]?.label ?? 'Step';
  }

  protected runsNothing(_kind: AutomationNodeKind): boolean {
    return false;
  }

  // ---- Editing --------------------------------------------------------------

  protected setCfg(id: string, key: string, value: string): void {
    this.patch(id, (s) => ({ ...s, config: { ...s.config, [key]: value } }));
  }

  protected readonly maxButtons = MAX_BUTTONS;
  protected readonly maxButtonTitle = MAX_BUTTON_TITLE;

  protected buttons(step: Pick<BuilderStep, 'config'>): ReplyButton[] {
    const v = step.config['buttons'];
    return Array.isArray(v)
      ? v.map((b) => ({ id: String(b?.id ?? ''), title: String(b?.title ?? '') }))
      : [];
  }

  protected addButton(step: BuilderStep): void {
    const list = this.buttons(step);
    if (list.length >= MAX_BUTTONS) return;
    this.setButtons(step.localId, [...list, { id: '', title: '' }]);
  }

  protected setButtonTitle(step: BuilderStep, index: number, title: string): void {
    const list = this.buttons(step);
    const others = list.filter((_, i) => i !== index).map((b) => b.id);
    list[index] = { title, id: buttonId(title, others) };
    this.setButtons(step.localId, list);
  }

  protected removeButton(step: BuilderStep, index: number): void {
    this.setButtons(
      step.localId,
      this.buttons(step).filter((_, i) => i !== index),
    );
  }

  /** The engine reads config.buttons as [{ id, title }]; an empty list is dropped so a plain message saves as before. */
  private setButtons(id: string, list: ReplyButton[]): void {
    this.patch(id, (s) => {
      const { buttons: _old, ...rest } = s.config;
      return { ...s, config: list.length ? { ...rest, buttons: list } : rest };
    });
  }

  /** Numbers are stored as numbers — the engine reads them with GetValue<int>, which throws on a string. */
  /** An optional whole-number setting: an empty or invalid box removes it, so "no limit" stays the default. */
  protected setLimit(id: string, key: string, value: string, max: number): void {
    const n = Math.floor(Number(value));
    this.patch(id, (s) => {
      const config = { ...s.config };
      if (!value.trim() || !Number.isFinite(n) || n < 1) delete config[key];
      else config[key] = Math.min(n, max);
      return { ...s, config };
    });
  }

  /** An on/off setting stored as a boolean; off removes the key so the step saves as it did before. */
  protected setBool(id: string, key: string, on: boolean): void {
    this.patch(id, (s) => {
      const config = { ...s.config };
      if (on) config[key] = true;
      else delete config[key];
      return { ...s, config };
    });
  }

  protected setNum(id: string, key: string, value: string): void {
    const n = Math.max(1, Math.floor(Number(value)) || 1);
    this.patch(id, (s) => ({ ...s, config: { ...s.config, [key]: n } }));
  }

  /** Changes one step's settings in whichever view is current. On the canvas this is not an undo point — see restoreStructure. */
  private patch(id: string, fn: (s: BuilderStep) => BuilderStep): void {
    this.saved.set(false);
    if (this.mode() === 'canvas') {
      this.nodes.update((ns) =>
        ns.map((n) =>
          n.id === id
            ? { ...n, config: fn({ localId: n.id, kind: n.kind, config: n.config }).config }
            : n,
        ),
      );
      return;
    }
    this.steps.update((list) => updateStep(list, id, fn));
  }

  protected waitUnit(step: BuilderStep): WaitUnit {
    const m = this.num(step, 'minutes') ?? 30;
    return m % 1440 === 0 ? 'days' : m % 60 === 0 ? 'hours' : 'minutes';
  }

  protected waitAmount(step: BuilderStep): number {
    return (this.num(step, 'minutes') ?? 30) / UNIT_MINUTES[this.waitUnit(step)];
  }

  protected setWait(step: BuilderStep, amount: number, unit: WaitUnit): void {
    const minutes = Math.max(1, Math.floor(amount) || 1) * UNIT_MINUTES[unit];
    this.patch(step.localId, (s) => ({ ...s, config: { ...s.config, minutes } }));
  }

  // Condition fields are either one of the contact fields or "attr.<key>" for a custom attribute.
  protected fieldChoice(step: BuilderStep): string {
    const f = this.cfg(step, 'field');
    return keyedPrefix(f) ?? f;
  }

  protected attributeKey(step: BuilderStep): string {
    const f = this.cfg(step, 'field');
    const prefix = keyedPrefix(f);
    return prefix ? f.slice(prefix.length) : '';
  }

  protected setFieldChoice(id: string, choice: string): void {
    this.setCfg(id, 'field', choice);
  }

  protected setAttributeKey(id: string, key: string, prefix: string = CUSTOM_ATTRIBUTE): void {
    this.setCfg(id, 'field', prefix + key.trim());
  }

  /** The AI voice call step's variables, one `name=value` per line; a value may name a contact field such as attr.plan. */
  protected variablesText(step: BuilderStep): string {
    const v = step.config['variables'];
    return v && typeof v === 'object'
      ? Object.entries(v as Record<string, unknown>)
          .map(([k, x]) => `${k}=${String(x ?? '')}`)
          .join('\n')
      : '';
  }

  protected setVariables(id: string, text: string): void {
    const out: Record<string, string> = {};
    for (const line of text.split('\n')) {
      const at = line.indexOf('=');
      const key = (at < 0 ? '' : line.slice(0, at)).trim();
      if (key) out[key] = line.slice(at + 1).trim();
    }
    this.patch(id, (st) => ({ ...st, config: { ...st.config, variables: out } }));
  }

  protected needsValue(step: BuilderStep): boolean {
    return OPERATORS.find((o) => o.value === this.cfg(step, 'operator'))?.needsValue ?? true;
  }

  /**
   * `owner` names the list being added to: 'root', a step's id (its otherwise list), or
   * `<id>#then` (the true list of a step whose paths rejoin).
   */
  protected addStep(owner: string, kind: AutomationNodeKind): void {
    this.saved.set(false);
    const step: BuilderStep = {
      localId: nextLocalId(),
      kind,
      config: this.defaultConfig(kind),
      otherwise: isBranching(kind) ? [] : undefined,
    };
    if (owner === 'root') {
      this.steps.update((list) => appendStep(list, null, step));
    } else if (owner.endsWith('#then')) {
      this.steps.update((list) => appendStep(list, owner.slice(0, -'#then'.length), step, 'then'));
    } else {
      this.steps.update((list) => appendStep(list, owner, step, 'otherwise'));
    }
    this.addMenu.set(null);
  }

  protected setRejoin(id: string, on: boolean): void {
    this.saved.set(false);
    this.steps.update((list) => setRejoinIn(list, id, on));
  }

  /** Whether the list named by `owner` belongs to a step whose paths rejoin. */
  protected rejoins(owner: string): boolean {
    const id = owner.endsWith('#then') ? owner.slice(0, -'#then'.length) : owner;
    const find = (list: BuilderStep[]): BuilderStep | undefined => {
      for (const s of list) {
        if (s.localId === id) return s;
        const hit = find(s.otherwise ?? []) ?? find(s.then ?? []);
        if (hit) return hit;
      }
      return undefined;
    };
    return !!find(this.steps())?.rejoin;
  }

  /** What the "true" branch of a rejoining step is called. */
  protected thenLabel(step: BuilderStep): string {
    if (step.kind === AutomationNodeKind.AiCall) return 'If the call meets its goal';
    return step.kind === AutomationNodeKind.WaitForReply ? 'If they reply' : 'If it matches';
  }

  /** The automation drawn as the graph the engine will run. */
  protected readonly flowMap = computed(() => {
    let n = 0;
    const nodes = stepsToGraph(this.steps(), () => `n${++n}`);
    if (nodes.length <= 2) return null; // just Trigger → End: nothing worth drawing yet
    const label = (node: { kind?: AutomationNodeKind }): string => {
      if (node.kind === AutomationNodeKind.Trigger) return 'Trigger';
      if (node.kind === AutomationNodeKind.End) return 'End';
      const text = KIND_META[node.kind ?? AutomationNodeKind.SendSessionMessage]?.label ?? 'Step';
      return text.length > 20 ? text.slice(0, 19) + '…' : text;
    };
    return layoutFlowMap(nodes, label);
  });

  private defaultConfig(kind: AutomationNodeKind): Record<string, unknown> {
    switch (kind) {
      case AutomationNodeKind.Wait:
        return { minutes: 30 };
      case AutomationNodeKind.WaitForReply:
        return { hours: 48 };
      case AutomationNodeKind.AiCall:
        return { purpose: '', waitHours: 24 };
      case AutomationNodeKind.Condition:
        return { field: 'contact.city', operator: 'equals', value: '' };
      case AutomationNodeKind.UpdateAttribute:
        return { key: '', value: '' };
      case AutomationNodeKind.CreateEnquiry:
        return { subject: '' };
      case AutomationNodeKind.StartFlow:
        return { flowId: '', text: '', buttonText: 'Open form' };
      case AutomationNodeKind.SendEmail:
        return { subject: '', body: 'Hello {contact.name},\n\n', marketing: 'false' };
      case AutomationNodeKind.SendSms:
        return { smsTemplateId: '', parameters: [] };
      case AutomationNodeKind.CreateTask:
        return { title: 'Follow up {contact.name}', notes: '', dueInHours: 24, priority: 'Normal' };
      default:
        return {};
    }
  }

  protected remove(id: string): void {
    this.saved.set(false);
    this.steps.update((list) => removeStep(list, id));
  }

  protected move(id: string, delta: -1 | 1): void {
    this.saved.set(false);
    this.steps.update((list) => moveStep(list, id, delta));
  }

  protected toggleAddMenu(owner: string): void {
    this.addMenu.update((open) => (open === owner ? null : owner));
  }

  /** What the "otherwise" branch of this step is called. */
  protected otherwiseLabel(step: BuilderStep): string {
    if (step.kind === AutomationNodeKind.AiCall)
      return `Otherwise — not answered, goal not met, or no result within ${this.num(step, 'waitHours') ?? 24} hours`;
    return step.kind === AutomationNodeKind.WaitForReply
      ? `If they don't reply within ${this.num(step, 'hours') ?? 48} hours`
      : "Otherwise — when it doesn't match";
  }

  // ---- Switching views -------------------------------------------------------

  private preferredMode(): Mode {
    try {
      return localStorage.getItem(MODE_KEY) === 'canvas' ? 'canvas' : 'list';
    } catch {
      return 'list';
    }
  }

  private rememberMode(mode: Mode): void {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Private window or blocked storage: the view just isn't remembered.
    }
  }

  private openCanvas(nodes: CanvasNode[]): void {
    this.nodes.set(needsLayout(nodes) ? tidy(nodes) : nodes);
    this.history.set([]);
    this.selectedId.set(null);
    this.mode.set('canvas');
  }

  /**
   * The step list as a graph with every stored node's id and place kept. Steps added in the list since have no place yet:
   * they are put beside whatever leads into them, or the whole thing is laid out if nothing has a place at all.
   */
  private graphFromSteps(): CanvasNode[] {
    const placed = new Set<string>();
    const walk = (list: BuilderStep[]) =>
      list.forEach((s) => {
        if (s.nodeId && s.x !== undefined) placed.add(s.nodeId);
        walk(s.then ?? []);
        walk(s.otherwise ?? []);
      });
    walk(this.steps());
    if (this.anchors.trigger) placed.add(this.anchors.trigger.id);
    if (this.anchors.end) placed.add(this.anchors.end.id);

    const nodes = fromDtos(stepsToGraph(this.steps(), undefined, this.anchors));
    if (needsLayout(nodes)) return tidy(nodes);
    return placeNew(nodes, new Set(nodes.filter((n) => !placed.has(n.id)).map((n) => n.id)));
  }

  protected switchTo(mode: Mode): void {
    if (mode === this.mode()) return;
    this.notice.set(null);

    if (mode === 'canvas') {
      this.openCanvas(this.graphFromSteps());
      this.rememberMode('canvas');
      return;
    }

    const parsed = graphToSteps(toNodeDtos(this.nodes()));
    if (!parsed.representable) {
      this.notice.set(
        `This automation can't be shown as a list: ${parsed.reason}. Keep editing it on the canvas.`,
      );
      return;
    }
    this.steps.set(parsed.steps);
    this.anchors = anchorsOf(toDtos(this.nodes()));
    this.notRepresentable.set(null);
    this.selectedId.set(null);
    this.mode.set('list');
    this.rememberMode('list');
  }

  // ---- Canvas edits --------------------------------------------------------------

  /** Every structural change on the canvas comes through here, so it can be undone. */
  protected commit(next: CanvasNode[]): void {
    const current = this.nodes();
    this.history.update((h) => [...h.slice(-(UNDO_DEPTH - 1)), current]);
    this.nodes.set(next);
    this.saved.set(false);
    this.notice.set(null);
  }

  protected undoCanvas(): void {
    const h = this.history();
    if (!h.length) return;
    this.nodes.set(restoreStructure(h[h.length - 1], this.nodes()));
    this.history.set(h.slice(0, -1));
    if (this.selectedId() && !this.nodes().some((n) => n.id === this.selectedId()))
      this.selectedId.set(null);
    this.saved.set(false);
  }

  protected tidyCanvas(): void {
    this.commit(tidy(this.nodes()));
    queueMicrotask(() => this.canvas()?.fit());
  }

  protected addFromPalette(e: { kind: AutomationNodeKind; x: number; y: number }): void {
    const node: CanvasNode = {
      id: crypto.randomUUID(),
      kind: e.kind,
      config: this.defaultConfig(e.kind),
      x: e.x,
      y: e.y,
      next: null,
      yes: null,
      no: null,
    };
    this.commit([...this.nodes(), node]);
    this.selectedId.set(node.id);
  }

  protected deleteSelected(): void {
    const id = this.selectedId();
    if (!id) return;
    const result = removeNode(this.nodes(), id);
    if ('error' in result) {
      this.notice.set(result.error);
      return;
    }
    this.selectedId.set(null);
    this.commit(result.nodes);
  }

  protected ports = portsOf;
  protected linkOf = linkOf;
  protected isFixed = isFixed;

  protected portName(kind: AutomationNodeKind, port: Port): string {
    if (port === 'next') return 'Then goes to';
    if (kind === AutomationNodeKind.AiCall)
      return port === 'yes' ? 'If the goal is met, goes to' : 'Otherwise, goes to';
    const reply = kind === AutomationNodeKind.WaitForReply;
    if (port === 'yes') return reply ? 'If they reply, goes to' : 'If it matches, goes to';
    return reply ? "If they don't reply, goes to" : "If it doesn't match, goes to";
  }

  /** The steps this way out could lead to — every step but the trigger and anything that would make a loop. */
  protected targetsFor(from: CanvasNode, port: Port): { id: string; label: string }[] {
    const nodes = this.nodes();
    return nodes
      .filter(
        (n) => n.id === linkOf(from, port) || connectProblem(nodes, from.id, port, n.id) === null,
      )
      .map((n) => ({ id: n.id, label: this.nodeLabel(n) }));
  }

  /** The same way-out wiring the canvas does by dragging, from a dropdown, for anyone not using a pointer. */
  protected setLink(from: string, port: Port, to: string): void {
    if (!to) {
      this.commit(disconnect(this.nodes(), from, port));
      return;
    }
    const result = connect(this.nodes(), from, port, to);
    if ('error' in result) this.notice.set(result.error);
    else this.commit(result.nodes);
  }

  /** A step's name as the dropdowns show it: its kind, what it does, and a number where two would read the same. */
  protected nodeLabel(n: CanvasNode): string {
    const card = this.describeNode(n);
    const base = card.detail ? `${card.title} — ${card.detail}` : card.title;
    const same = this.nodes().filter((x) => {
      const c = this.describeNode(x);
      return (c.detail ? `${c.title} — ${c.detail}` : c.title) === base;
    });
    return same.length > 1 ? `${base} (${same.indexOf(n) + 1})` : base;
  }

  /** What a canvas card says about a step, in a few words. */
  protected readonly describeNode = (n: CanvasNode): CanvasCard => {
    const meta = KIND_META[n.kind];
    const title =
      n.kind === AutomationNodeKind.Trigger ? 'When this happens' : (meta?.label ?? 'Step');
    const icon = meta?.icon ?? 'automation';
    const s = { localId: n.id, kind: n.kind, config: n.config } as BuilderStep;
    const clip = (t: string) => (t.length > 34 ? t.slice(0, 33) + '…' : t);
    let detail = '';
    switch (n.kind) {
      case AutomationNodeKind.Trigger:
        detail =
          this.trigger() === AutomationTriggerKind.InboundKeyword
            ? `Keywords: ${this.keywords() || '—'}`
            : 'Set above';
        break;
      case AutomationNodeKind.End:
        detail = 'The journey stops';
        break;
      case AutomationNodeKind.SendSessionMessage: {
        const count = this.buttons(s).length;
        detail = this.cfg(s, 'text').trim() ? `“${this.cfg(s, 'text').trim()}”` : 'No message yet';
        if (count) detail = `Buttons: ${count} · ${detail}`;
        break;
      }
      case AutomationNodeKind.SendTemplate:
        detail =
          this.templateOptions().find((t) => t.id === this.cfg(s, 'templateId'))?.name ??
          'No template chosen';
        break;
      case AutomationNodeKind.Wait:
        detail = `${this.waitAmount(s)} ${this.waitUnit(s)}`;
        break;
      case AutomationNodeKind.WaitForReply:
        detail = `Up to ${this.num(s, 'hours') ?? 48} hours`;
        if (this.cfg(s, 'saveAs')) detail += ` · saves as ${this.cfg(s, 'saveAs')}`;
        break;
      case AutomationNodeKind.Condition: {
        const field =
          this.fieldChoice(s) === CUSTOM_ATTRIBUTE
            ? this.attributeKey(s) || 'attribute'
            : this.fieldChoice(s) === CALL_FIELD
              ? `AI call: ${this.attributeKey(s) || 'field'}`
              : (CONDITION_FIELDS.find((f) => f.value === this.cfg(s, 'field'))?.label ?? 'field');
        const op = OPERATORS.find((o) => o.value === this.cfg(s, 'operator'));
        detail = `${field} ${op?.label ?? '?'}${op?.needsValue ? ' ' + (this.cfg(s, 'value') || '…') : ''}`;
        break;
      }
      case AutomationNodeKind.AssignAgent:
        detail =
          this.agentOptions().find((a) => a.id === this.cfg(s, 'userId'))?.name ?? 'Nobody chosen';
        break;
      case AutomationNodeKind.UpdateAttribute:
        detail = this.cfg(s, 'key')
          ? `${this.cfg(s, 'key')} = ${this.cfg(s, 'value')}`
          : 'No attribute yet';
        break;
      case AutomationNodeKind.CreateEnquiry:
        detail = this.cfg(s, 'subject') || 'From automation';
        break;
      case AutomationNodeKind.Webhook:
        detail =
          this.webhookOptions().find((w) => w.id === this.cfg(s, 'subscriptionId'))?.name ??
          'No endpoint chosen';
        break;
      case AutomationNodeKind.StartFlow:
        detail =
          this.flowOptions().find((f) => f.id === this.cfg(s, 'flowId'))?.name ?? 'No flow chosen';
        break;
      case AutomationNodeKind.SendEmail:
        detail = this.cfg(s, 'subject').trim()
          ? `“${this.cfg(s, 'subject').trim()}”`
          : 'No subject yet';
        break;
      case AutomationNodeKind.SendSms:
        detail =
          this.smsTemplates().find((t) => t.id === this.cfg(s, 'smsTemplateId'))?.name ??
          'No SMS template chosen';
        break;
      case AutomationNodeKind.CreateTask:
        detail = `${this.cfg(s, 'title') || 'Follow up'} · due in ${this.num(s, 'dueInHours') ?? 24} h`;
        break;
      case AutomationNodeKind.AiCall:
        detail =
          (this.cfg(s, 'line') === 'phone'
            ? 'Phone line · '
            : this.cfg(s, 'line') === 'sip'
              ? 'SIP trunk · '
              : '') +
          (this.cfg(s, 'purpose').trim()
            ? `“${this.cfg(s, 'purpose').trim()}”`
            : `Waits up to ${this.num(s, 'waitHours') ?? 24} hours`);
        break;
    }
    return { title, detail: clip(detail), icon };
  };

  // ---- Validation -----------------------------------------------------------

  /** What is wrong with one step's settings, worded to follow "Step 3 (Send a message): ". */
  private stepProblems(s: Pick<BuilderStep, 'kind' | 'config'>): string[] {
    const step = s as BuilderStep;
    const out: string[] = [];
    switch (s.kind) {
      case AutomationNodeKind.SendSessionMessage:
        if (!this.cfg(step, 'text').trim()) out.push('write the message.');
        out.push(...buttonProblems(this.buttons(step)));
        break;
      case AutomationNodeKind.SendTemplate:
        if (!this.cfg(step, 'templateId')) out.push('choose a template.');
        break;
      case AutomationNodeKind.AssignAgent:
        if (!this.cfg(step, 'userId'))
          out.push('choose who to assign to — without one it clears the owner.');
        break;
      case AutomationNodeKind.UpdateAttribute:
        if (!this.cfg(step, 'key').trim()) out.push('give the attribute a name.');
        break;
      case AutomationNodeKind.Webhook:
        if (!this.cfg(step, 'subscriptionId')) out.push('choose one of your webhook endpoints.');
        break;
      case AutomationNodeKind.StartFlow:
        if (!this.cfg(step, 'flowId')) out.push('choose a published flow.');
        if (!this.cfg(step, 'text').trim()) out.push('write the message that comes with the form.');
        if (this.cfg(step, 'buttonText').length > 20)
          out.push('keep the button text to 20 characters.');
        break;
      case AutomationNodeKind.SendEmail:
        if (!this.cfg(step, 'subject').trim()) out.push('give the email a subject.');
        if (!this.cfg(step, 'body').trim()) out.push('write the email.');
        break;
      case AutomationNodeKind.SendSms: {
        const t = this.smsTemplates().find((x) => x.id === this.cfg(step, 'smsTemplateId'));
        if (!this.cfg(step, 'smsTemplateId')) out.push('choose an SMS template.');
        else if (t && !t.approved) out.push('the chosen SMS template is not approved yet.');
        break;
      }
      case AutomationNodeKind.CreateTask: {
        if (!this.cfg(step, 'title').trim()) out.push('give the task a title.');
        const h = this.num(step, 'dueInHours') ?? 24;
        if (h > 8760) out.push('make the task due within a year.');
        break;
      }
      case AutomationNodeKind.AiCall: {
        const hours = this.num(step, 'waitHours') ?? 24;
        if (hours < 1 || hours > 168) out.push('wait between 1 and 168 hours for the result.');
        if (this.cfg(step, 'purpose').length > 500)
          out.push('keep the reason for the call under 500 characters.');
        break;
      }
      case AutomationNodeKind.Condition: {
        const field = this.cfg(step, 'field');
        const known = CONDITION_FIELDS.some((f) => f.value === field);
        const prefix = keyedPrefix(field);
        const attribute = !!prefix && field.length > prefix.length;
        if (!known && !attribute)
          out.push("pick what to check — this field isn't one the engine can read.");
        if (!OPERATORS.some((o) => o.value === this.cfg(step, 'operator')))
          out.push('pick how to compare it.');
        else if (this.needsValue(step) && !this.cfg(step, 'value').trim())
          out.push('give the value to compare against.');
        break;
      }
    }
    return out;
  }

  private collectIssues(list: BuilderStep[], where: string): string[] {
    const out: string[] = [];
    list.forEach((s, i) => {
      // Each piece is translated on its own (whole sentences are what the dictionary holds), then joined.
      const at = `${where}${this.i18n.t('Step {0} ({1})', i + 1, this.i18n.t(this.label(s.kind)))}`;
      out.push(...this.stepProblems(s).map((p) => `${at}: ${this.i18n.t(p)}`));
      if (s.then?.length)
        out.push(...this.collectIssues(s.then, `${at} › ${this.i18n.t('if true')} › `));
      if (s.otherwise?.length)
        out.push(...this.collectIssues(s.otherwise, `${at} › ${this.i18n.t('otherwise')} › `));
    });
    return out;
  }

  /** The canvas's steps with something to fix, by id, so they can be outlined and listed. */
  protected readonly canvasProblems = computed(() => {
    const out = new Map<string, string[]>();
    for (const n of this.nodes()) {
      if (isFixed(n.kind)) continue;
      const problems = this.stepProblems(n);
      if (problems.length) out.set(n.id, problems);
    }
    return out;
  });

  protected readonly flagged = computed(() => new Set(this.canvasProblems().keys()));

  protected readonly canvasIssues = computed(() =>
    [...this.canvasProblems()].flatMap(([id, problems]) => {
      const n = this.nodes().find((x) => x.id === id)!;
      return problems.map((p) => ({
        id,
        text: `${this.i18n.t(this.label(n.kind))}: ${this.i18n.t(p)}`,
      }));
    }),
  );

  /** Saved, but no contact will ever get to them — worth saying, not worth refusing a save over. */
  protected readonly stranded = computed(() =>
    this.mode() === 'canvas' ? unreachable(this.nodes()) : [],
  );

  // ---- Save -----------------------------------------------------------------

  protected readonly canSave = computed(
    () =>
      !this.saving() &&
      !this.loading() &&
      (this.mode() === 'canvas' || this.notRepresentable() === null),
  );

  protected async save(): Promise<void> {
    const count = this.mode() === 'canvas' ? this.canvasIssues().length : this.issues().length;
    if (count > 0) {
      this.error.set(
        this.mode() === 'canvas'
          ? count === 1
            ? 'Fix 1 thing first — the steps marked with ! on the canvas.'
            : `Fix ${count} things first — the steps marked with ! on the canvas.`
          : count === 1
            ? 'Fix 1 thing first — see the list above.'
            : `Fix ${count} things first — see the list above.`,
      );
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    try {
      const nodes = this.mode() === 'canvas' ? toDtos(this.nodes()) : toDtos(this.graphFromSteps());
      await this.store.saveAutomation(this.automationId(), {
        name: this.name().trim(),
        channelId: this.channelId(),
        trigger: this.trigger(),
        triggerConfigJson: this.triggerConfigJson(),
        nodes,
      });
      this.saved.set(true);
    } catch (e: unknown) {
      this.error.set(readError(e, 'The automation could not be saved.'));
    } finally {
      this.saving.set(false);
    }
  }

  private triggerConfigJson(): string {
    if (this.trigger() === AutomationTriggerKind.InboundKeyword) {
      const kw = this.keywords()
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      return JSON.stringify({ keywords: kw });
    }
    if (this.trigger() === AutomationTriggerKind.EnquiryStageChanged) {
      return JSON.stringify({
        pipelineId: this.stagePipelineId() || undefined,
        stageId: this.stageId() || undefined,
      });
    }
    if (isAiCallTrigger(this.trigger())) {
      return JSON.stringify(
        aiCallTriggerConfig(this.trigger(), this.callDirection(), this.callOutcome()),
      );
    }
    if (isDueDateTrigger(this.trigger())) {
      // An invalid number is sent as typed so the API refuses it with its message, rather than being saved as something else.
      return JSON.stringify({
        days: parseDueDays(this.dueDays(), minDueDays(this.trigger())) ?? this.dueDays(),
        ...(this.trigger() === AutomationTriggerKind.InvoiceOverdue && this.assignedOnly()
          ? { assignedOnly: true }
          : {}),
      });
    }
    // Every other trigger (a segment drip's segment, for one) is configured elsewhere: save it back untouched.
    return this.rawTriggerConfig;
  }
}
