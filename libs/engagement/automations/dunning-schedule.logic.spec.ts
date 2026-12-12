import { describe, expect, it } from 'vitest';
import { AutomationNodeDto } from '@autoreach/api/automation';
import { AutomationNodeKind } from '@autoreach/api/messaging';
import {
  DunningCatalog,
  DunningRow,
  dunningProblems,
  newRow,
  nodesToRows,
  rowsToNodes,
  starterRows,
  triggerDays,
} from './dunning-schedule.logic';

const catalog: DunningCatalog = {
  whatsapp: new Map([['t1', { name: 'payment_due', variables: 3, approved: true }]]),
  sms: new Map([['s1', { name: 'pay_sms', variables: 2, approved: true }]]),
};

const ready = (): DunningRow[] => [
  { ...newRow('whatsapp', 3), templateId: 't1' },
  { ...newRow('email', 7) },
  { ...newRow('call', 15), purpose: 'Ask when payment will be made' },
  { ...newRow('sms', 30), smsTemplateId: 's1' },
];

let n = 0;
const ids = () => `n${++n}`;
const asDtos = (rows: DunningRow[]): AutomationNodeDto[] =>
  rowsToNodes(rows, catalog, {}, ids).map((x) => ({ ...x }) as AutomationNodeDto);

describe('dunning schedule', () => {
  it('starts on the earliest reminder and waits only the gap between reminders', () => {
    const nodes = rowsToNodes(ready(), catalog);
    const waits = nodes
      .filter((x) => x.kind === AutomationNodeKind.Wait)
      .map((x) => JSON.parse(x.configJson!).days);
    expect(triggerDays(ready())).toBe(3);
    expect(waits).toEqual([4, 8, 15]);
    expect(nodes[0].kind).toBe(AutomationNodeKind.Trigger);
    expect(nodes.at(-1)!.kind).toBe(AutomationNodeKind.End);
  });

  it('puts two reminders on the same day back to back with no wait', () => {
    const rows = [{ ...newRow('whatsapp', 7), templateId: 't1' }, newRow('email', 7)];
    expect(rowsToNodes(rows, catalog).some((x) => x.kind === AutomationNodeKind.Wait)).toBe(false);
  });

  it('fills a WhatsApp template with one value per variable', () => {
    const nodes = rowsToNodes(ready(), catalog);
    const send = nodes.find((x) => x.kind === AutomationNodeKind.SendTemplate)!;
    expect(JSON.parse(send.configJson!).parameters).toHaveLength(3);
  });

  it('round-trips the schedule through the stored graph', () => {
    const parsed = nodesToRows(asDtos(ready()), 3);
    expect(parsed.representable).toBe(true);
    if (!parsed.representable) return;
    expect(parsed.rows.map((r) => [r.days, r.channel])).toEqual([
      [3, 'whatsapp'],
      [7, 'email'],
      [15, 'call'],
      [30, 'sms'],
    ]);
    expect(parsed.rows[0].templateId).toBe('t1');
    expect(parsed.rows[2].purpose).toBe('Ask when payment will be made');
    expect(parsed.rows[2].line).toBe('phone');
  });

  it('refuses to show a graph that has steps it does not manage', () => {
    const nodes = asDtos([{ ...newRow('whatsapp', 3), templateId: 't1' }]);
    const send = nodes.find((x) => x.kind === AutomationNodeKind.SendTemplate)!;
    send.kind = AutomationNodeKind.Webhook;
    const parsed = nodesToRows(nodes, 3);
    expect(parsed.representable).toBe(false);
  });

  it('lists what is missing before saving', () => {
    const rows = [
      newRow('whatsapp', 3),
      { ...newRow('email', 7), subject: ' ' },
      newRow('sms', 10),
    ];
    const problems = dunningProblems(rows, catalog);
    expect(problems.some((p) => p.includes('choose an approved template'))).toBe(true);
    expect(problems.some((p) => p.includes('subject'))).toBe(true);
    expect(problems.some((p) => p.includes('SMS template'))).toBe(true);
    expect(dunningProblems([], catalog)).toEqual(['Add at least one reminder.']);
    expect(dunningProblems(ready(), catalog)).toEqual([]);
  });

  it('rejects days outside 0 to 365 and unapproved templates', () => {
    const cat: DunningCatalog = {
      ...catalog,
      whatsapp: new Map([['t1', { name: 'x', variables: 1, approved: false }]]),
    };
    const problems = dunningProblems([{ ...newRow('whatsapp', 400), templateId: 't1' }], cat);
    expect(problems.some((p) => p.includes('0 to 365'))).toBe(true);
    expect(problems.some((p) => p.includes('not approved'))).toBe(true);
  });

  it('offers a starter schedule across all four channels', () => {
    expect(starterRows().map((r) => r.channel)).toEqual(['whatsapp', 'email', 'call', 'sms']);
  });
});
