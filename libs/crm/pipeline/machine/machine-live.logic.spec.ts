import { describe, expect, it } from 'vitest';

import { TagState } from '@autoreach/api/telemetry/tag-state.enum';
import {
  agentSettings,
  ago,
  buildChart,
  deviceStatus,
  formatValue,
  formProblem,
  needsMapping,
  parseLimit,
  rangeHours,
  sortTags,
  stateLabel,
  stateTone,
  tagName,
  toDevice,
  toForm,
  toPoints,
  toTag,
  toUpdate,
} from './machine-live.logic';

const NOW = new Date('2026-12-09T12:00:00Z');
const form = (over: Partial<ReturnType<typeof toForm>> = {}) => ({
  ...toForm(toTag({ id: 't' })),
  ...over,
});

describe('machine-live.logic', () => {
  it('reads a device and tells reporting from quiet, waiting and revoked', () => {
    const base = { id: 'd', name: 'Gateway', isActive: true };
    expect(deviceStatus(toDevice({ ...base, lastSeenAtUtc: '2026-12-09T11:55:00Z' }), NOW)).toEqual(
      { label: 'Reporting', tone: 'good' },
    );
    expect(deviceStatus(toDevice({ ...base, lastSeenAtUtc: '2026-12-09T11:30:00Z' }), NOW)).toEqual(
      { label: 'Quiet', tone: 'bad' },
    );
    expect(deviceStatus(toDevice(base), NOW)).toEqual({
      label: 'Waiting for the agent',
      tone: 'warn',
    });
    expect(deviceStatus(toDevice({ ...base, isActive: false }), NOW)).toEqual({
      label: 'Revoked',
      tone: 'neutral',
    });
    expect(toDevice({}).name).toBe('Device');
  });

  it('writes the two settings the agent needs, with the endpoint built from the API address', () => {
    expect(agentSettings('https://api.example.com/', 'arti_abc')).toBe(
      'AUTOREACH_ENDPOINT=https://api.example.com/api/telemetry/batch\nAUTOREACH_DEVICE_TOKEN=arti_abc',
    );
  });

  it('shows a tag by its label, else its key, and says which still need naming', () => {
    expect(tagName({ label: 'Drive temp', key: 'p.t' })).toBe('Drive temp');
    expect(tagName({ label: '  ', key: 'p.t' })).toBe('p.t');
    expect(needsMapping({ label: null })).toBe(true);
    expect(needsMapping({ label: 'x' })).toBe(false);
  });

  it('puts critical tags first, then warnings, then unmapped ones, then the rest by name', () => {
    const tags = [
      toTag({ id: 'n', key: 'b', label: 'B', state: TagState.Normal }),
      toTag({ id: 'u', key: 'zz', state: TagState.Unknown }),
      toTag({ id: 'w', key: 'c', label: 'C', state: TagState.Warn }),
      toTag({ id: 'c', key: 'd', label: 'D', state: TagState.Critical }),
      toTag({ id: 'a', key: 'a', label: 'A', state: TagState.Normal }),
    ];
    expect(sortTags(tags).map((t) => t.id)).toEqual(['c', 'w', 'u', 'a', 'n']);
  });

  it('names and colours the states', () => {
    expect(stateLabel(TagState.Critical)).toBe('Critical');
    expect(stateLabel(TagState.Unknown)).toBe('No limits set');
    expect(stateTone(TagState.Warn)).toBe('warn');
    expect(stateTone(TagState.Normal)).toBe('good');
    expect(stateTone(TagState.Unknown)).toBe('neutral');
  });

  it('formats values with their unit and says how long ago a reading was', () => {
    expect(formatValue(null, 'rpm')).toBe('—');
    expect(formatValue(41.5678, '°C')).toBe('41.57 °C');
    expect(formatValue(1412.4, 'rpm')).toBe('1,412 rpm');
    expect(formatValue(7, null)).toBe('7');
    expect(ago(null, NOW)).toBe('never');
    expect(ago('2026-12-09T11:59:30Z', NOW)).toBe('just now');
    expect(ago('2026-12-09T11:30:00Z', NOW)).toBe('30 min ago');
    expect(ago('2026-12-09T08:00:00Z', NOW)).toBe('4 h ago');
    expect(ago('2026-12-05T12:00:00Z', NOW)).toBe('4 days ago');
  });

  it('turns the form into the update, an empty box meaning no limit', () => {
    expect(parseLimit('')).toBeNull();
    expect(parseLimit(' 1,250.5 ')).toBe(1250.5);
    expect(parseLimit('abc')).toBeNaN();
    expect(
      toUpdate(
        form({
          label: ' Drive 1 temp ',
          unit: '°C',
          warnHigh: '70',
          criticalHigh: '90',
          opensTicket: true,
        }),
      ),
    ).toEqual({
      label: 'Drive 1 temp',
      unit: '°C',
      componentId: null,
      isRunHours: false,
      warnLow: null,
      warnHigh: 70,
      criticalLow: null,
      criticalHigh: 90,
      opensTicketOnCritical: true,
    });
  });

  it('refuses the same limits the API refuses', () => {
    expect(formProblem(form())).toBeNull();
    expect(formProblem(form({ warnHigh: '70', criticalHigh: '90' }))).toBeNull();
    expect(formProblem(form({ warnHigh: 'x' }))).toContain('number');
    expect(formProblem(form({ warnLow: '80', warnHigh: '70' }))).toContain('warning low');
    expect(formProblem(form({ criticalLow: '5', criticalHigh: '5' }))).toContain('critical low');
    expect(formProblem(form({ warnHigh: '95', criticalHigh: '90' }))).toContain('not be above');
    expect(formProblem(form({ warnLow: '1', criticalLow: '5' }))).toContain('not be below');
    expect(formProblem(form({ opensTicket: true }))).toContain('critical line');
    expect(formProblem(form({ opensTicket: true, criticalHigh: '90' }))).toBeNull();
  });

  it('draws the average as a line, the range as a band, and threshold lines inside the range', () => {
    const points = toPoints([
      { hourUtc: '2026-12-09T10:00:00Z', min: 10, max: 30, average: 20 },
      { hourUtc: '2026-12-09T08:00:00Z', min: 0, max: 20, average: 10 },
      { hourUtc: '2026-12-09T09:00:00Z', min: 5, max: 25, average: 15 },
    ]);
    expect(points.map((p) => p.avg)).toEqual([10, 15, 20]);

    const chart = buildChart(points, 200, 100, { warn: [25, 500], critical: [null, 28] });
    expect(chart.empty).toBe(false);
    expect(chart.line.startsWith('M0.0,')).toBe(true);
    expect(chart.line.split('L')).toHaveLength(3);
    expect(chart.band.endsWith('Z')).toBe(true);
    expect(chart.lines.map((l) => l.tone)).toEqual(['warn', 'bad']); // 500 is out of range: not drawn
    expect(chart.lines[0].y).toBeGreaterThan(chart.lines[1].y); // 25 sits below 28 on the page
  });

  it('copes with no points and with a flat series', () => {
    expect(buildChart([], 200, 100).empty).toBe(true);
    const flat = buildChart(
      toPoints([{ hourUtc: '2026-12-09T10:00:00Z', min: 7, max: 7, average: 7 }]),
      200,
      100,
    );
    expect(flat.empty).toBe(false);
    expect(flat.yMax).toBeGreaterThan(flat.yMin);
    expect(flat.line).toContain('100.0,'); // a single point sits in the middle
  });

  it('knows the hours in each range', () => {
    expect(rangeHours('24h')).toBe(24);
    expect(rangeHours('7d')).toBe(168);
    expect(rangeHours('30d')).toBe(720);
  });
});
