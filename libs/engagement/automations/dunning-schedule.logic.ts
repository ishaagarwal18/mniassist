import { AutomationNodeDto, CreateUpdateAutomationNodeDto } from '@autoreach/api/automation';
import { AutomationNodeKind } from '@autoreach/api/messaging';
import {
  BuilderStep,
  GraphAnchors,
  graphToSteps,
  stepsToGraph,
} from '@autoreach/core/models/automation-graph';
import { DUE_MAX_DAYS } from './due-date-trigger';

/** The furthest before the due date a reminder can be set (the API refuses more). */
export const DUE_MAX_DAYS_BEFORE = 90;

/**
 * The payment-reminder (dunning) schedule: one row per reminder, each "N days after the due date, on this channel".
 * It is stored as an ordinary Invoice overdue automation (trigger, then the reminders with a Wait between them), so the
 * engine's own rules apply to every row: nobody is contacted about an invoice paid since, opt-outs and consent are kept,
 * and calls wait for the calling hours. This file turns the rows into that graph and back.
 */
export type DunningChannel = 'whatsapp' | 'email' | 'sms' | 'call' | 'task';
export type TaskPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type DunningCallLine = 'phone' | 'sip' | 'whatsapp';

export interface DunningRow {
  /** Local key for the list; not stored. */
  key: string;
  /** Days after the due date; a negative number is days before it. */
  days: number;
  channel: DunningChannel;
  /** WhatsApp: the approved template and what fills each {{n}}. */
  templateId: string;
  params: string[];
  /** Email. */
  subject: string;
  body: string;
  /** SMS: the DLT-approved template and what fills each variable. */
  smsTemplateId: string;
  smsParams: string[];
  /** Call: which line the AI agent rings on and what it is told the call is about. */
  line: DunningCallLine;
  purpose: string;
  /** Escalation: a task for the customer's owner. */
  taskTitle: string;
  taskNotes: string;
  taskPriority: TaskPriority;
  /** Any step: only for customers of these risk tiers ("high", "medium,high"…); empty is every customer. */
  onlyTiers: string;
  /** Any step: wait for the next open day of the collection calendar instead of going out on a day off or holiday. */
  skipClosedDays: boolean;
  /** Call: most calls a day, minutes between calls and most attempts; null is no limit. */
  maxCallsPerDay: number | null;
  minGapMinutes: number | null;
  maxAttempts: number | null;
  /** Settings of the step this screen has no box for (set in the automation builder), kept as they are when the schedule is saved. */
  extra: Record<string, unknown>;
}

/** The risk tiers a step can be limited to, as the engine reads them. */
export const TIER_CHOICES: readonly { value: string; label: string }[] = [
  { value: '', label: 'Every customer' },
  { value: 'high', label: 'High risk only' },
  { value: 'medium,high', label: 'Medium and high risk' },
  { value: 'low', label: 'Low risk only' },
  { value: 'low,medium', label: 'Low and medium risk' },
];

/** The values a reminder can fill in, as the engine reads them. */
export const DUNNING_FIELDS: readonly { value: string; label: string }[] = [
  { value: 'contact.name', label: "Customer's name" },
  { value: 'contact.company', label: 'Company' },
  { value: 'due.number', label: 'Invoice number' },
  { value: 'due.amount', label: 'Amount due' },
  { value: 'due.date', label: 'Due date' },
  { value: 'due.days', label: 'Days overdue' },
  { value: 'due.until', label: 'Days until due' },
  // What the customer promised on a call; with no promise these give the due date and the amount due.
  { value: 'due.promised_date', label: 'Promised payment date' },
  { value: 'due.promised_amount', label: 'Promised amount' },
];

export const DEFAULT_EMAIL_BODY =
  'Hello {contact.name},\n\nThis is a reminder that invoice {due.number} for {due.amount}, due on {due.date}, is still unpaid ({due.days} days overdue).\n\nIf you have already paid, please ignore this message.';

export const DEFAULT_TASK_TITLE = 'Chase unpaid invoice {due.number}';

export const DEFAULT_TASK_NOTES =
  'Invoice {due.number} for {due.amount} is {due.days} days overdue. Call {contact.name} and agree a payment date.';

export const DUNNING_AUTOMATION_NAME = 'Payment reminders (dunning schedule)';

/** The "standard" schedule is the one that starts for every overdue invoice; other schedules start only for what is assigned to them. */
export const STANDARD_SCHEDULE_LABEL = 'Standard schedule';

/** The longest name a schedule can have. */
export const SCHEDULE_NAME_MAX = 100;

/** A payment-reminder schedule as listed: an Invoice overdue automation, with whether it starts for everyone or only what is assigned to it. */
export interface ScheduleSummary {
  id: string;
  name: string;
  /** Active (on), anything else is off. */
  active: boolean;
  assignedOnly: boolean;
}

/** Whether a schedule's trigger settings say it starts only for the customers and invoices assigned to it. */
export function readAssignedOnly(triggerConfigJson: string | null | undefined): boolean {
  try {
    const o = JSON.parse(triggerConfigJson || '{}') as { assignedOnly?: unknown };
    return o.assignedOnly === true || o.assignedOnly === 'true';
  } catch {
    return false;
  }
}

/** The trigger settings a schedule is saved with. `assignedOnly` is left out when it starts for everyone, as the standard one always was. */
export function scheduleConfigJson(days: number, assignedOnly: boolean): string {
  return JSON.stringify(assignedOnly ? { days, assignedOnly: true } : { days });
}

/** Why this name cannot be used, or null. Names are compared ignoring case and spaces at the ends. */
export function scheduleNameProblem(
  name: string,
  schedules: readonly ScheduleSummary[],
  currentId: string | null,
): string | null {
  const n = name.trim();
  if (!n) return 'Give the schedule a name.';
  if (n.length > SCHEDULE_NAME_MAX) return `Keep the name to ${SCHEDULE_NAME_MAX} characters.`;
  const clash = schedules.find(
    (s) => s.id !== currentId && s.name.trim().toLowerCase() === n.toLowerCase(),
  );
  return clash ? `There is already a schedule called "${clash.name}".` : null;
}

/**
 * The other schedules that are on and start for everyone. Two of them on at once means a customer gets both sets of reminders, so the screen
 * warns before a second one is switched on.
 */
export function otherEveryoneSchedules(
  schedules: readonly ScheduleSummary[],
  currentId: string | null,
): ScheduleSummary[] {
  return schedules.filter((s) => s.id !== currentId && s.active && !s.assignedOnly);
}

export const CHANNEL_LABEL: Record<DunningChannel, string> = {
  whatsapp: 'WhatsApp message',
  email: 'Email',
  sms: 'SMS',
  call: 'AI phone call',
  task: 'Task for your team',
};

let counter = 0;
const nextKey = (): string => `d${++counter}`;

export function newRow(channel: DunningChannel = 'whatsapp', days = 7): DunningRow {
  return {
    key: nextKey(),
    days,
    channel,
    templateId: '',
    params: [],
    subject: 'Payment reminder: invoice {due.number}',
    body: DEFAULT_EMAIL_BODY,
    smsTemplateId: '',
    smsParams: [],
    line: 'phone',
    purpose: '',
    taskTitle: DEFAULT_TASK_TITLE,
    taskNotes: DEFAULT_TASK_NOTES,
    taskPriority: 'High',
    onlyTiers: '',
    skipClosedDays: false,
    maxCallsPerDay: null,
    minGapMinutes: null,
    maxAttempts: null,
    extra: {},
  };
}

/** A starting schedule: a message at 3 days, an email at 7, a call at 15, an SMS at 30 and a task for your team at 45. */
export function starterRows(): DunningRow[] {
  return [
    newRow('whatsapp', 3),
    newRow('email', 7),
    newRow('call', 15),
    newRow('sms', 30),
    newRow('task', 45),
  ];
}

export interface DunningCatalog {
  /** Approved WhatsApp templates: how many variables each has. */
  whatsapp: ReadonlyMap<string, { name: string; variables: number; approved: boolean }>;
  sms: ReadonlyMap<string, { name: string; variables: number; approved: boolean }>;
}

/** Everything that would make the saved schedule do nothing or be refused, one sentence each. */
export function dunningProblems(rows: readonly DunningRow[], catalog: DunningCatalog): string[] {
  const out: string[] = [];
  if (rows.length === 0) out.push('Add at least one reminder.');
  const sorted = sortRows(rows);
  sorted.forEach((r, i) => {
    const at = `Reminder ${i + 1} (${CHANNEL_LABEL[r.channel]}, day ${r.days})`;
    if (Number.isInteger(r.days) && r.days < -DUE_MAX_DAYS_BEFORE)
      out.push(
        `${at}: a reminder can be set up to ${DUE_MAX_DAYS_BEFORE} days before the due date.`,
      );
    else if (!Number.isInteger(r.days) || r.days > DUE_MAX_DAYS)
      out.push(`${at}: the day must be a whole number from 0 to ${DUE_MAX_DAYS}.`);
    switch (r.channel) {
      case 'whatsapp': {
        const t = catalog.whatsapp.get(r.templateId);
        if (!r.templateId) out.push(`${at}: choose an approved template.`);
        else if (t && !t.approved) out.push(`${at}: the chosen template is not approved yet.`);
        break;
      }
      case 'email':
        if (!r.subject.trim()) out.push(`${at}: give the email a subject.`);
        if (!r.body.trim()) out.push(`${at}: write the email.`);
        break;
      case 'sms': {
        const t = catalog.sms.get(r.smsTemplateId);
        if (!r.smsTemplateId) out.push(`${at}: choose an SMS template.`);
        else if (t && !t.approved) out.push(`${at}: the chosen SMS template is not approved yet.`);
        break;
      }
      case 'call':
        if (r.purpose.length > 500)
          out.push(`${at}: keep the reason for the call under 500 characters.`);
        break;
      case 'task':
        if (!r.taskTitle.trim()) out.push(`${at}: give the task a title.`);
        else if (r.taskTitle.length > 250)
          out.push(`${at}: keep the task title under 250 characters.`);
        break;
    }
  });
  return out;
}

export const sortRows = (rows: readonly DunningRow[]): DunningRow[] =>
  [...rows].sort((a, b) => a.days - b.days);

/** What the trigger starts on: the earliest reminder's day. */
export const triggerDays = (rows: readonly DunningRow[]): number =>
  rows.length ? Math.min(...rows.map((r) => r.days)) : 0;

/** The parameters for a template with `count` variables, padded with the customer's name and trimmed to fit. */
export function fitParams(current: readonly string[], count: number): string[] {
  return Array.from(
    { length: count },
    (_, i) => current[i] ?? DUNNING_FIELDS[Math.min(i, DUNNING_FIELDS.length - 1)].value,
  );
}

/**
 * A step's settings: this screen's defaults, then the settings it keeps from the builder, then what the row shows, then the step's
 * who-and-when options (risk tier, closed days). `shown` is what the row has a box for.
 */
function withPolicy(
  row: DunningRow,
  defaults: Record<string, unknown>,
  shown: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...defaults,
    ...row.extra,
    ...shown,
    ...(row.onlyTiers ? { onlyTiers: row.onlyTiers } : {}),
    ...(row.skipClosedDays ? { skipClosedDays: true } : {}),
  };
}

/** The settings of a stored step that this screen has no box for, and the options it does show. */
const MANAGED: Record<DunningChannel, readonly string[]> = {
  whatsapp: ['templateId', 'parameters'],
  email: ['subject', 'body'],
  sms: ['smsTemplateId', 'parameters'],
  call: ['purpose', 'line', 'maxCallsPerDay', 'minGapMinutes', 'maxAttempts'],
  task: ['title', 'notes', 'priority'],
};

function policyOf(channel: DunningChannel, c: Record<string, unknown>): Partial<DunningRow> {
  const managed = new Set([...MANAGED[channel], 'onlyTiers', 'skipClosedDays']);
  const whole = (k: string): number | null =>
    typeof c[k] === 'number' && Number.isInteger(c[k]) && (c[k] as number) > 0
      ? (c[k] as number)
      : null;
  return {
    onlyTiers: text(c, 'onlyTiers'),
    skipClosedDays: c['skipClosedDays'] === true || c['skipClosedDays'] === 'true',
    ...(channel === 'call'
      ? {
          maxCallsPerDay: whole('maxCallsPerDay'),
          minGapMinutes: whole('minGapMinutes'),
          maxAttempts: whole('maxAttempts'),
        }
      : {}),
    extra: Object.fromEntries(Object.entries(c).filter(([k]) => !managed.has(k))),
  };
}

function stepOf(row: DunningRow, catalog: DunningCatalog, localId: string): BuilderStep {
  switch (row.channel) {
    case 'whatsapp':
      return {
        localId,
        kind: AutomationNodeKind.SendTemplate,
        config: withPolicy(row, {
          templateId: row.templateId,
          parameters: fitParams(
            row.params,
            catalog.whatsapp.get(row.templateId)?.variables ?? row.params.length,
          ),
        }),
      };
    case 'email':
      return {
        localId,
        kind: AutomationNodeKind.SendEmail,
        config: withPolicy(
          row,
          { marketing: 'false' },
          { subject: row.subject.trim(), body: row.body },
        ),
      };
    case 'sms':
      return {
        localId,
        kind: AutomationNodeKind.SendSms,
        config: withPolicy(row, {
          smsTemplateId: row.smsTemplateId,
          parameters: fitParams(
            row.smsParams,
            catalog.sms.get(row.smsTemplateId)?.variables ?? row.smsParams.length,
          ),
        }),
      };
    case 'call':
      return {
        localId,
        kind: AutomationNodeKind.AiCall,
        // Both outcomes carry on to the next reminder: an unanswered call must not end the schedule.
        rejoin: true,
        config: withPolicy(
          row,
          { waitHours: 24 },
          {
            purpose: row.purpose.trim(),
            ...(row.line === 'whatsapp' ? {} : { line: row.line }),
            ...(row.maxCallsPerDay ? { maxCallsPerDay: row.maxCallsPerDay } : {}),
            ...(row.minGapMinutes ? { minGapMinutes: row.minGapMinutes } : {}),
            ...(row.maxAttempts ? { maxAttempts: row.maxAttempts } : {}),
          },
        ),
      };
    case 'task':
      return {
        localId,
        kind: AutomationNodeKind.CreateTask,
        config: withPolicy(
          row,
          { dueInHours: 24 },
          { title: row.taskTitle.trim(), notes: row.taskNotes, priority: row.taskPriority },
        ),
      };
  }
}

/** The reminders as the node graph to save: a Wait of the gap between two reminders, none for the same day. */
export function rowsToNodes(
  rows: readonly DunningRow[],
  catalog: DunningCatalog,
  anchors: GraphAnchors = {},
  newId?: () => string,
): CreateUpdateAutomationNodeDto[] {
  const sorted = sortRows(rows);
  const steps: BuilderStep[] = [];
  sorted.forEach((row, i) => {
    const gap = i === 0 ? 0 : row.days - sorted[i - 1].days;
    if (gap > 0)
      steps.push({ localId: nextKey(), kind: AutomationNodeKind.Wait, config: { days: gap } });
    steps.push(stepOf(row, catalog, nextKey()));
  });
  return stepsToGraph(steps, newId, anchors);
}

export type ParsedSchedule =
  { representable: true; rows: DunningRow[] } | { representable: false; reason: string };

const waitDays = (config: Record<string, unknown>): number => {
  const n = (k: string): number | undefined =>
    typeof config[k] === 'number' ? (config[k] as number) : undefined;
  const days = n('days');
  if (days !== undefined) return days;
  const hours = n('hours');
  if (hours !== undefined) return Math.round(hours / 24);
  const minutes = n('minutes');
  return minutes !== undefined ? Math.round(minutes / 1440) : 0;
};

const text = (config: Record<string, unknown>, key: string): string =>
  typeof config[key] === 'string' ? (config[key] as string) : '';

const list = (config: Record<string, unknown>, key: string): string[] =>
  Array.isArray(config[key]) ? (config[key] as unknown[]).map((v) => String(v)) : [];

/**
 * The reminders in a stored automation. A graph this screen did not write (branches, other kinds of step) is reported rather
 * than shown, because saving the rows back would rewrite it.
 */
export function nodesToRows(
  nodes: readonly AutomationNodeDto[],
  startDays: number,
): ParsedSchedule {
  const parsed = graphToSteps(nodes);
  if (!parsed.representable)
    return { representable: false, reason: parsed.reason ?? 'its steps do not form a simple list' };

  const rows: DunningRow[] = [];
  let day = startDays;
  for (const step of parsed.steps) {
    const c = step.config;
    switch (step.kind) {
      case AutomationNodeKind.Wait:
        day += waitDays(c);
        break;
      case AutomationNodeKind.SendTemplate:
        rows.push({
          ...newRow('whatsapp', day),
          templateId: text(c, 'templateId'),
          params: list(c, 'parameters'),
          ...policyOf('whatsapp', c),
        });
        break;
      case AutomationNodeKind.SendEmail:
        rows.push({
          ...newRow('email', day),
          subject: text(c, 'subject'),
          body: text(c, 'body'),
          ...policyOf('email', c),
        });
        break;
      case AutomationNodeKind.SendSms:
        rows.push({
          ...newRow('sms', day),
          smsTemplateId: text(c, 'smsTemplateId'),
          smsParams: list(c, 'parameters'),
          ...policyOf('sms', c),
        });
        break;
      case AutomationNodeKind.AiCall: {
        if (step.otherwise?.length || step.then?.length)
          return {
            representable: false,
            reason: 'a call has its own steps for answered or unanswered',
          };
        const line = text(c, 'line');
        rows.push({
          ...newRow('call', day),
          line: line === 'sip' ? 'sip' : line === 'phone' ? 'phone' : 'whatsapp',
          purpose: text(c, 'purpose'),
          ...policyOf('call', c),
        });
        break;
      }
      case AutomationNodeKind.CreateTask: {
        const priority = text(c, 'priority');
        rows.push({
          ...newRow('task', day),
          taskTitle: text(c, 'title'),
          taskNotes: text(c, 'notes'),
          taskPriority:
            priority === 'Low' || priority === 'Urgent' || priority === 'High'
              ? priority
              : 'Normal',
          ...policyOf('task', c),
        });
        break;
      }
      default:
        return { representable: false, reason: 'it has a step this screen does not manage' };
    }
  }
  return { representable: true, rows };
}

export type SchedulePresetKey = 'gentle' | 'standard' | 'firm';

export interface SchedulePreset {
  key: SchedulePresetKey;
  label: string;
  /** One line for the person choosing: who it suits. */
  description: string;
  /** The name a new schedule made from it starts with. */
  name: string;
  rows: () => DunningRow[];
}

const CALL_FRIENDLY =
  'Be friendly and brief. Remind the customer that the invoice is overdue and ask when it will be paid. Record any date they promise. If they say they have already paid, ask for the payment date and the UTR and note it. If they dispute the invoice or ask for bank details, note that. Never threaten or mention legal action. Offer to resend the invoice on WhatsApp.';

const CALL_FIRM =
  'Be polite but firm. The invoice is well overdue and earlier reminders have not worked. Ask for a payment date today and record it. If they say they have already paid, ask for the payment date and the UTR and note it. If they dispute the invoice or ask for bank details, note that. Never threaten or mention legal action.';

const dated = (
  channel: DunningChannel,
  days: number,
  patch: Partial<DunningRow> = {},
): DunningRow => ({
  ...newRow(channel, days),
  skipClosedDays: true,
  ...patch,
});

/**
 * Starting points for a new schedule. The WhatsApp steps come without a template (each workspace has its own approved ones) and the
 * screen fills one in when it can; a person still checks the wording and the days before switching it on.
 */
export const SCHEDULE_PRESETS: readonly SchedulePreset[] = [
  {
    key: 'gentle',
    label: 'Gentle',
    description:
      'For customers you want to keep warm: a heads-up, light reminders, a call only after three weeks.',
    name: 'Gentle reminders',
    rows: () => [
      dated('email', -3, { subject: 'Payment due soon: invoice {due.number}' }),
      dated('whatsapp', 3),
      dated('email', 10),
      dated('call', 21, {
        purpose: CALL_FRIENDLY,
        maxCallsPerDay: 1,
        minGapMinutes: 120,
        maxAttempts: 2,
      }),
      dated('task', 45),
    ],
  },
  {
    key: 'standard',
    label: 'Standard',
    description:
      'A heads-up, then reminders at 1 and 7 days, a call at 15 and a task for your team at 30.',
    name: 'Standard reminders',
    rows: () => [
      dated('email', -3, { subject: 'Payment due soon: invoice {due.number}' }),
      dated('whatsapp', 1),
      dated('email', 1),
      dated('whatsapp', 7),
      dated('email', 7, {
        subject: 'Second reminder: invoice {due.number} is {due.days} days overdue',
      }),
      dated('call', 15, {
        purpose: CALL_FRIENDLY,
        maxCallsPerDay: 1,
        minGapMinutes: 120,
        maxAttempts: 2,
      }),
      dated('task', 30),
    ],
  },
  {
    key: 'firm',
    label: 'Firm',
    description:
      'For slow payers: reminders from day 1, a call at day 3, and an urgent task for your team at 21 days.',
    name: 'Firm reminders',
    rows: () => [
      dated('whatsapp', 1),
      dated('email', 1),
      dated('call', 3, {
        purpose: CALL_FIRM,
        maxCallsPerDay: 1,
        minGapMinutes: 120,
        maxAttempts: 3,
      }),
      dated('whatsapp', 7),
      dated('email', 10, {
        subject: 'Final reminder: invoice {due.number} is {due.days} days overdue',
      }),
      dated('call', 14, {
        purpose: CALL_FIRM,
        maxCallsPerDay: 1,
        minGapMinutes: 120,
        maxAttempts: 3,
      }),
      dated('task', 21, { taskPriority: 'Urgent' }),
    ],
  },
];

/** The WhatsApp template and values to put on a preset's WhatsApp steps: the pay-link reminder if the workspace has it, else the plain one. */
export function pickReminderTemplate(
  templates: readonly { id: string; name: string; variables: number }[],
): { id: string; params: string[] } | null {
  const t =
    templates.find((x) => x.name === 'payment_reminder_link') ??
    templates.find((x) => x.name === 'payment_reminder');
  if (!t) return null;
  const values = ['contact.name', 'due.number', 'due.amount', 'due.date'];
  return { id: t.id, params: values.slice(0, t.variables) };
}
