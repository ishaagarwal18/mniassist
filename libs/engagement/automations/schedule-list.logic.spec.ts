import { describe, expect, it } from 'vitest';

import {
  SCHEDULE_PRESETS,
  DUE_MAX_DAYS_BEFORE,
  dunningProblems,
  pickReminderTemplate,
  ScheduleSummary,
  otherEveryoneSchedules,
  readAssignedOnly,
  scheduleConfigJson,
  scheduleNameProblem,
} from './dunning-schedule.logic';

const s = (id: string, name: string, active = true, assignedOnly = false): ScheduleSummary => ({
  id,
  name,
  active,
  assignedOnly,
});

describe('readAssignedOnly', () => {
  it('is true only when the trigger settings say so', () => {
    expect(readAssignedOnly('{"days":-3,"assignedOnly":true}')).toBe(true);
    expect(readAssignedOnly('{"days":-3,"assignedOnly":"true"}')).toBe(true);
    expect(readAssignedOnly('{"days":-3}')).toBe(false);
    expect(readAssignedOnly('{"assignedOnly":false}')).toBe(false);
  });

  it('is false for empty or broken settings', () => {
    expect(readAssignedOnly(null)).toBe(false);
    expect(readAssignedOnly('')).toBe(false);
    expect(readAssignedOnly('not json')).toBe(false);
  });
});

describe('scheduleConfigJson', () => {
  it('keeps the standard schedule saved as before and marks an assigned-only one', () => {
    expect(scheduleConfigJson(-3, false)).toBe('{"days":-3}');
    expect(JSON.parse(scheduleConfigJson(-3, true))).toEqual({ days: -3, assignedOnly: true });
  });

  it('round-trips through readAssignedOnly', () => {
    expect(readAssignedOnly(scheduleConfigJson(1, true))).toBe(true);
    expect(readAssignedOnly(scheduleConfigJson(1, false))).toBe(false);
  });
});

describe('scheduleNameProblem', () => {
  const list = [s('a', 'Standard schedule'), s('b', 'Key accounts')];

  it('asks for a name', () => {
    expect(scheduleNameProblem('   ', list, null)).toBe('Give the schedule a name.');
  });

  it("refuses another schedule's name, ignoring case and spaces at the ends", () => {
    expect(scheduleNameProblem(' key ACCOUNTS ', list, null)).toContain('Key accounts');
  });

  it('lets a schedule keep its own name', () => {
    expect(scheduleNameProblem('Key accounts', list, 'b')).toBeNull();
  });

  it('refuses a name that is too long', () => {
    expect(scheduleNameProblem('x'.repeat(101), list, null)).toContain('100');
    expect(scheduleNameProblem('x'.repeat(100), list, null)).toBeNull();
  });
});

describe('otherEveryoneSchedules', () => {
  it('lists the other schedules that are on and start for everyone', () => {
    const list = [
      s('a', 'Standard', true, false),
      s('b', 'Key accounts', true, true),
      s('c', 'Old standard', false, false),
      s('d', 'Second standard', true, false),
    ];
    expect(otherEveryoneSchedules(list, 'a').map((x) => x.id)).toEqual(['d']);
    expect(otherEveryoneSchedules(list, null).map((x) => x.id)).toEqual(['a', 'd']);
  });
});

describe('SCHEDULE_PRESETS', () => {
  const catalog = {
    whatsapp: new Map([['t1', { name: 'payment_reminder_link', variables: 4, approved: true }]]),
    sms: new Map(),
  };

  it('offers a gentle, a standard and a firm schedule, each with its own name', () => {
    expect(SCHEDULE_PRESETS.map((p) => p.key)).toEqual(['gentle', 'standard', 'firm']);
    expect(new Set(SCHEDULE_PRESETS.map((p) => p.name)).size).toBe(3);
  });

  it('keeps every reminder inside the days the server accepts, in order', () => {
    for (const p of SCHEDULE_PRESETS) {
      const days = p.rows().map((r) => r.days);
      expect(days).toEqual([...days].sort((a, b) => a - b));
      for (const d of days) {
        expect(d).toBeGreaterThanOrEqual(-DUE_MAX_DAYS_BEFORE);
        expect(d).toBeLessThanOrEqual(365);
      }
    }
  });

  it('has nothing to fix once the WhatsApp steps have a template, so it can be saved as it comes', () => {
    for (const p of SCHEDULE_PRESETS) {
      const rows = p
        .rows()
        .map((r) =>
          r.channel === 'whatsapp'
            ? {
                ...r,
                templateId: 't1',
                params: ['contact.name', 'due.number', 'due.amount', 'due.date'],
              }
            : r,
        );
      expect(dunningProblems(rows, catalog)).toEqual([]);
    }
  });

  it('waits for the next open day on every step', () => {
    for (const p of SCHEDULE_PRESETS) expect(p.rows().every((r) => r.skipClosedDays)).toBe(true);
  });

  it('gives each preset its own copy of the rows', () => {
    const a = SCHEDULE_PRESETS[0].rows();
    const b = SCHEDULE_PRESETS[0].rows();
    expect(a[0].key).not.toBe(b[0].key);
  });
});

describe('pickReminderTemplate', () => {
  it('prefers the pay-link reminder and fills the values the template has room for', () => {
    const t = pickReminderTemplate([
      { id: 'plain', name: 'payment_reminder', variables: 4 },
      { id: 'link', name: 'payment_reminder_link', variables: 4 },
    ]);
    expect(t).toEqual({
      id: 'link',
      params: ['contact.name', 'due.number', 'due.amount', 'due.date'],
    });
  });

  it('falls back to the plain reminder, and to nothing', () => {
    expect(
      pickReminderTemplate([{ id: 'plain', name: 'payment_reminder', variables: 3 }])?.params,
    ).toHaveLength(3);
    expect(pickReminderTemplate([{ id: 'x', name: 'something_else', variables: 4 }])).toBeNull();
  });
});
