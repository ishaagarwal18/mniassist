import type {
  AssignScheduleInput,
  CollectionCalendarDto,
  OverdueInvoiceDto,
  UpdateCollectionCalendarInput,
} from '@autoreach/api/automation';
import { WEEK } from './auto-reply.logic';

/** The editable collections calendar: which weekdays are open (by .NET day number) and the holidays as local dates. */
export interface CalendarForm {
  timeZoneId: string;
  open: Record<number, boolean>;
  holidays: { date: string; name: string }[];
}

export const MAX_HOLIDAYS = 100;

export function calendarForm(dto: CollectionCalendarDto): CalendarForm {
  const open: Record<number, boolean> = {};
  for (const w of WEEK) open[w.day] = !!dto.days.find((d) => d.day === w.day)?.isOpen;
  return {
    timeZoneId: dto.timeZoneId,
    open,
    holidays: dto.holidays.map((h) => ({ date: h.date, name: h.name })),
  };
}

/** The API input, or the reason the form cannot be saved. Opening times are fixed: only the open days matter to collections. */
export function calendarInput(f: CalendarForm): UpdateCollectionCalendarInput | string {
  if (!WEEK.some((w) => f.open[w.day])) return 'Leave at least one weekday open.';
  const dates = f.holidays.map((h) => h.date);
  if (dates.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) return 'Give every holiday a date.';
  if (new Set(dates).size !== dates.length) return 'Each holiday date can be listed once.';
  if (f.holidays.length > MAX_HOLIDAYS) return `List at most ${MAX_HOLIDAYS} holidays.`;
  return {
    timeZoneId: f.timeZoneId,
    days: WEEK.map((w) =>
      f.open[w.day]
        ? { day: w.day, isOpen: true, opens: '09:30', closes: '18:30' }
        : { day: w.day, isOpen: false, opens: null, closes: null },
    ),
    holidays: f.holidays.map((h) => ({ date: h.date, name: h.name.trim() })),
  };
}

/** The chip colour for a risk tier. */
export const riskTone = (tier: string): 'good' | 'amber' | 'bad' =>
  tier === 'high' ? 'bad' : tier === 'medium' ? 'amber' : 'good';

/** What the schedule chip says: the schedule's name and whether it was given to the invoice or to the customer. */
export function scheduleLabel(
  o: Pick<OverdueInvoiceDto, 'scheduleName' | 'scheduleScope'>,
): string {
  if (!o.scheduleName) return 'Standard';
  return `${o.scheduleName} (${o.scheduleScope === 'invoice' ? 'this invoice' : 'this customer'})`;
}

/** The API input for giving an invoice, or all of its customer's invoices, a schedule. */
export function assignInput(
  o: Pick<OverdueInvoiceDto, 'kind' | 'invoiceId' | 'customerId'>,
  scope: 'customer' | 'invoice',
  automationId: string,
): AssignScheduleInput {
  return scope === 'customer'
    ? { scope, customerId: o.customerId, automationId }
    : { scope, invoiceKind: o.kind, invoiceId: o.invoiceId, automationId };
}
