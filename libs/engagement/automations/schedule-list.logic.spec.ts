import { describe, expect, it } from 'vitest';

import {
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
