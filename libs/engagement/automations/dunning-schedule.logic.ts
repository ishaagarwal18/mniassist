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
}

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

function stepOf(row: DunningRow, catalog: DunningCatalog, localId: string): BuilderStep {
  switch (row.channel) {
    case 'whatsapp':
      return {
        localId,
        kind: AutomationNodeKind.SendTemplate,
        config: {
          templateId: row.templateId,
          parameters: fitParams(
            row.params,
            catalog.whatsapp.get(row.templateId)?.variables ?? row.params.length,
          ),
        },
      };
    case 'email':
      return {
        localId,
        kind: AutomationNodeKind.SendEmail,
        config: { subject: row.subject.trim(), body: row.body, marketing: 'false' },
      };
    case 'sms':
      return {
        localId,
        kind: AutomationNodeKind.SendSms,
        config: {
          smsTemplateId: row.smsTemplateId,
          parameters: fitParams(
            row.smsParams,
            catalog.sms.get(row.smsTemplateId)?.variables ?? row.smsParams.length,
          ),
        },
      };
    case 'call':
      return {
        localId,
        kind: AutomationNodeKind.AiCall,
        // Both outcomes carry on to the next reminder: an unanswered call must not end the schedule.
        rejoin: true,
        config: {
          purpose: row.purpose.trim(),
          waitHours: 24,
          ...(row.line === 'whatsapp' ? {} : { line: row.line }),
        },
      };
    case 'task':
      return {
        localId,
        kind: AutomationNodeKind.CreateTask,
        config: {
          title: row.taskTitle.trim(),
          notes: row.taskNotes,
          dueInHours: 24,
          priority: row.taskPriority,
        },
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
        });
        break;
      case AutomationNodeKind.SendEmail:
        rows.push({ ...newRow('email', day), subject: text(c, 'subject'), body: text(c, 'body') });
        break;
      case AutomationNodeKind.SendSms:
        rows.push({
          ...newRow('sms', day),
          smsTemplateId: text(c, 'smsTemplateId'),
          smsParams: list(c, 'parameters'),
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
        });
        break;
      }
      default:
        return { representable: false, reason: 'it has a step this screen does not manage' };
    }
  }
  return { representable: true, rows };
}
