import { ActionItem } from '@autoreach/core/services/dashboard.service';

/** What Home knows about the day's business work: tasks, unpaid invoices and stock. Null = not loaded or not allowed. */
export interface WorkFacts {
  readonly tasksOverdue: number | null;
  readonly tasksDueToday: number | null;
  readonly invoicesOverdue: number | null;
  readonly overdueInPaise: number;
  readonly draftInvoices: number | null;
  readonly lowStock: number | null;
  /** Open conversations someone marked High or Urgent in the Inbox. Null/absent = not loaded or not allowed. */
  readonly importantChats?: ImportantChats | null;
}

export interface ImportantChats {
  readonly count: number;
  readonly urgent: number;
  readonly unread: number;
  /** Who they are, most urgent and most recent first (at most three). */
  readonly names: readonly string[];
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Turns the day's facts into "Needs you today" rows, most urgent first. Each row says what is
 * waiting, why it matters, and opens the page where it is done.
 */
export function workItems(f: WorkFacts, inr: (paise: number) => string): ActionItem[] {
  const items: ActionItem[] = [];
  const chats = f.importantChats;
  if (chats?.count) {
    const who = chats.names.join(', ') + (chats.count > chats.names.length ? ' and more' : '');
    items.push({
      icon: 'inbox',
      tone: chats.urgent ? 'bad' : 'amber',
      title: `${plural(chats.count, 'important conversation needs', 'important conversations need')} you`,
      meta: `${who}${chats.unread ? ` · ${chats.unread} unread` : ''}`,
      route: '/inbox',
    });
  }
  if (f.tasksOverdue) {
    items.push({
      icon: 'check',
      tone: 'bad',
      title: `${plural(f.tasksOverdue, 'task is', 'tasks are')} overdue`,
      meta: 'Finish them or move the due date',
      route: '/tasks',
    });
  }
  if (f.invoicesOverdue) {
    items.push({
      icon: 'document',
      tone: 'bad',
      title: `${plural(f.invoicesOverdue, 'invoice is', 'invoices are')} past the due date`,
      meta: `${inr(f.overdueInPaise)} still to collect. Send a reminder or record the payment`,
      route: '/sales/invoices',
    });
  }
  if (f.tasksDueToday) {
    items.push({
      icon: 'check',
      tone: 'amber',
      title: `${plural(f.tasksDueToday, 'task is', 'tasks are')} due today`,
      meta: 'Your list for today',
      route: '/tasks',
    });
  }
  if (f.draftInvoices) {
    items.push({
      icon: 'document',
      tone: 'amber',
      title: `${plural(f.draftInvoices, 'draft invoice is', 'draft invoices are')} not issued yet`,
      meta: 'The customer has not received them. Check and issue',
      route: '/sales/invoices',
    });
  }
  if (f.lowStock) {
    items.push({
      icon: 'machine',
      tone: 'amber',
      title: `${plural(f.lowStock, 'item is', 'items are')} below minimum stock`,
      meta: 'Order more before they run out',
      route: '/stock/planning',
    });
  }
  return items;
}

/** Overdue = issued or part-paid, money still due, and the due date has passed. */
export function overdueInvoices(
  invoices: readonly { dueDateUtc?: string; balanceDueInPaise: number }[],
  now: Date,
): { count: number; paise: number } {
  let count = 0;
  let paise = 0;
  for (const i of invoices) {
    if (i.balanceDueInPaise > 0 && i.dueDateUtc && new Date(i.dueDateUtc) < now) {
      count++;
      paise += i.balanceDueInPaise;
    }
  }
  return { count, paise };
}

/** The conversations marked High or Urgent that are still open (not closed, not resolved), for Home. */
export function importantConversations(
  conversations: readonly {
    state?: number | null;
    status?: number | null;
    priority?: number | null;
    unreadCount?: number | null;
    contactDisplayName?: string | null;
    contactCompanyName?: string | null;
    contactWaId?: string | null;
    lastInboundAtUtc?: string | null;
  }[],
): ImportantChats {
  const CLOSED = 2;
  const RESOLVED = 2;
  const HIGH = 2;
  const URGENT = 3;
  const hot = conversations
    .filter((c) => (c.priority ?? 0) >= HIGH && c.state !== CLOSED && c.status !== RESOLVED)
    .sort(
      (a, b) =>
        (b.priority ?? 0) - (a.priority ?? 0) ||
        (Date.parse(b.lastInboundAtUtc ?? '') || 0) - (Date.parse(a.lastInboundAtUtc ?? '') || 0),
    );
  return {
    count: hot.length,
    urgent: hot.filter((c) => c.priority === URGENT).length,
    unread: hot.reduce((n, c) => n + (c.unreadCount ?? 0), 0),
    names: hot
      .slice(0, 3)
      .map((c) => c.contactDisplayName || c.contactCompanyName || c.contactWaId || 'Someone'),
  };
}
