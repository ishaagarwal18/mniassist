import { describe, expect, it } from 'vitest';

import type { InstalledComponentDto } from '@autoreach/api/pipeline/installed-component.service';

import { sortParts, toHeader, toPartRow, FIELD_MACHINE_TABS } from './field-machine.logic';

/** A component with only the fields a test cares about. */
const dto = (o: Partial<InstalledComponentDto>) => o as InstalledComponentDto;

describe('field machine logic', () => {
  it('reads the machine heading with defaults', () => {
    expect(toHeader({})).toEqual({
      description: 'Machine',
      serialNumber: null,
      makeModel: '',
      site: '',
      contactId: null,
    });
    expect(
      toHeader({
        description: 'Press 4',
        make: 'Siemens',
        model: 'S7-1500',
        siteName: 'Pune',
        siteCity: 'Chakan',
        serialNumber: 'SN1',
      }),
    ).toMatchObject({ makeModel: 'Siemens S7-1500', site: 'Pune, Chakan', serialNumber: 'SN1' });
  });

  it('flags a part whose maker has stopped or is stopping it', () => {
    expect(toPartRow(dto({ id: 'a', partNumber: 'X', stage: 0 })).flagged).toBe(false);
    expect(toPartRow(dto({ id: 'a', partNumber: 'X' })).flagged).toBe(false);
    expect(toPartRow(dto({ id: 'a', partNumber: 'X', stage: 3 })).flagged).toBe(true);
    expect(toPartRow(dto({ id: 'a', partNumber: 'X', stage: 1 })).flagged).toBe(true);
  });

  it('lists parts by position as a cabinet reads, with unplaced parts last', () => {
    const rows = sortParts([
      toPartRow(dto({ id: '1', partNumber: 'B', position: 'Rack 0 slot 10' })),
      toPartRow(dto({ id: '2', partNumber: 'A', position: 'Rack 0 slot 2' })),
      toPartRow(dto({ id: '3', partNumber: 'C' })),
      toPartRow(dto({ id: '4', partNumber: 'D', position: 'Rack 0 slot 2' })),
    ]);
    expect(rows.map((r) => r.id)).toEqual(['2', '4', '1', '3']);
  });

  it('has the four tabs an engineer needs, status first', () => {
    expect(FIELD_MACHINE_TABS.map((t) => t.id)).toEqual([
      'status',
      'parts',
      'timeline',
      'documents',
    ]);
  });
});
