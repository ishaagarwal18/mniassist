import { describe, expect, it } from 'vitest';

import { AssetActionKind } from '@autoreach/api/pipeline/asset-action-kind.enum';
import { AssetHealthBand } from '@autoreach/api/pipeline/asset-health-band.enum';
import { AssetHealthSignal } from '@autoreach/api/pipeline/asset-health-signal.enum';
import {
  actionTarget,
  bandLabel,
  bandTone,
  dateStatus,
  DIAL_LENGTH,
  dialDash,
  signalText,
  toOverview,
  topDeductions,
  weightsProblem,
  WEIGHT_FIELDS,
} from './machine-overview.logic';

const GOOD_WEIGHTS = {
  discontinued: 15,
  endOfSupport: 25,
  partsCap: 40,
  openBreakdown: 20,
  breakdown: 5,
  breakdownCap: 15,
  pmOverdue: 10,
  calibrationOverdue: 10,
  noCover: 10,
  componentsUnchecked: 5,
  activeAlarm: 15,
  goodFrom: 80,
  watchFrom: 50,
};

describe('machine-overview.logic', () => {
  it('reads the API overview with defaults for what is missing', () => {
    const empty = toOverview({});
    expect(empty).toMatchObject({
      score: null,
      band: null,
      deductions: [],
      actions: [],
      runHours: null,
      hoursToService: null,
    });
    expect(empty.dates.amcEndsOn).toBeNull();

    const full = toOverview({
      score: 75,
      band: AssetHealthBand.Watch,
      deductions: [{ signal: AssetHealthSignal.NoCover, points: 10 }],
      nextActions: [{ kind: AssetActionKind.RenewAmc, priority: 80 }],
      dates: { amcEndsOn: '2027-01-01T00:00:00Z' },
    });
    expect(full.actions[0]).toEqual({
      kind: AssetActionKind.RenewAmc,
      priority: 80,
      relatedId: null,
    });
    expect(full.dates.amcEndsOn).toBe('2027-01-01T00:00:00Z');
  });

  it('names the bands and gives them a tone', () => {
    expect(bandLabel(AssetHealthBand.AtRisk)).toBe('At risk');
    expect(bandLabel(null)).toBe('Not scored');
    expect(bandTone(AssetHealthBand.Good)).toBe('good');
    expect(bandTone(AssetHealthBand.Watch)).toBe('warn');
    expect(bandTone(AssetHealthBand.AtRisk)).toBe('bad');
  });

  it('draws the dial as a share of the circle and keeps it inside 0 to 100', () => {
    const [filled] = dialDash(50).split(' ').map(Number);
    expect(filled).toBeCloseTo(DIAL_LENGTH / 2, 1);
    expect(dialDash(null).startsWith('0.00')).toBe(true);
    expect(Number(dialDash(250).split(' ')[0])).toBeCloseTo(DIAL_LENGTH, 1);
  });

  it('picks the three biggest deductions', () => {
    const top = topDeductions([
      { signal: AssetHealthSignal.ComponentsUnchecked, points: 5 },
      { signal: AssetHealthSignal.OpenBreakdown, points: 20 },
      { signal: AssetHealthSignal.NoCover, points: 10 },
      { signal: AssetHealthSignal.PmOverdue, points: 10 },
    ]);
    expect(top.map((d) => d.points)).toEqual([20, 10, 10]);
    expect(signalText(AssetHealthSignal.OpenBreakdown)).toBe('A breakdown is open');
  });

  it('sends each action to a page that exists, a breakdown to its own ticket', () => {
    expect(
      actionTarget(
        { kind: AssetActionKind.ResolveBreakdown, priority: 100, relatedId: 't1' },
        null,
      ),
    ).toEqual({
      type: 'link',
      url: '/helpdesk/t1',
    });
    expect(
      actionTarget({ kind: AssetActionKind.MigrateParts, priority: 90, relatedId: null }, 'c1'),
    ).toEqual({
      type: 'link',
      url: '/obsolescence',
      query: { contactId: 'c1' },
    });
    expect(
      actionTarget({ kind: AssetActionKind.RenewAmc, priority: 80, relatedId: null }, null),
    ).toEqual({
      type: 'link',
      url: '/renewals',
    });
    expect(
      actionTarget({ kind: AssetActionKind.AddCover, priority: 50, relatedId: null }, null),
    ).toEqual({
      type: 'link',
      url: '/quotations/new',
    });
    expect(
      actionTarget({ kind: AssetActionKind.CheckComponents, priority: 30, relatedId: null }, null),
    ).toEqual({ type: 'parts' });
    expect(
      actionTarget({ kind: AssetActionKind.InvestigateAlarm, priority: 95, relatedId: null }, null),
    ).toEqual({ type: 'live' });
  });

  it('marks a date overdue, soon (within 60 days), ok or not set', () => {
    const now = new Date('2026-12-09T00:00:00Z');
    expect(dateStatus(null, now)).toBe('none');
    expect(dateStatus('2026-12-01T00:00:00Z', now)).toBe('overdue');
    expect(dateStatus('2027-01-15T00:00:00Z', now)).toBe('soon');
    expect(dateStatus('2027-06-01T00:00:00Z', now)).toBe('ok');
    expect(dateStatus('not a date', now)).toBe('none');
  });

  it('checks the weights the way the API does', () => {
    expect(weightsProblem(GOOD_WEIGHTS)).toBeNull();
    expect(weightsProblem({ ...GOOD_WEIGHTS, openBreakdown: -1 })).toContain('Open breakdown');
    expect(weightsProblem({ ...GOOD_WEIGHTS, endOfSupport: 101 })).toContain('out of support');
    expect(weightsProblem({ ...GOOD_WEIGHTS, goodFrom: 50, watchFrom: 50 })).toBe(
      'Good must start above Watch.',
    );
    expect(weightsProblem({ ...GOOD_WEIGHTS, watchFrom: 0 })).toContain('Watch from');
    expect(WEIGHT_FIELDS).toHaveLength(13);
  });
});
