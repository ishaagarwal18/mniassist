import { describe, expect, it } from 'vitest';

import { AssetHealthBand } from '@autoreach/api/pipeline/asset-health-band.enum';
import { AssetNodeKind } from '@autoreach/api/pipeline/asset-node-kind.enum';
import {
  flattenTree,
  type SiteNode,
  toSiteView,
  machinesUnder,
  nodePath,
  subtreeIds,
  paiseToRupees,
  pdfFileName,
  suggestedChildKind,
  toSiteRow,
  toSummary,
} from './sites.logic';

function node(
  id: string,
  parentId: string | null,
  name: string,
  sortOrder = 0,
  machineCount = 0,
): SiteNode {
  return { id, siteId: 's', parentId, name, kind: AssetNodeKind.Line, sortOrder, machineCount };
}

const NODES = [
  node('c', 'b', 'Panel A', 0, 2),
  node('b', 'a', 'Line 3', 1, 1),
  node('a', null, 'Plant 1', 0),
  node('d', 'a', 'Line 1', 0, 4),
  node('x', null, 'Utilities', 1, 3),
];

describe('sites.logic', () => {
  it('draws depth first, siblings by their order, with depth and position', () => {
    const rows = flattenTree(NODES);
    expect(rows.map((r) => r.node.name)).toEqual([
      'Plant 1',
      'Line 1',
      'Line 3',
      'Panel A',
      'Utilities',
    ]);
    expect(rows.map((r) => r.depth)).toEqual([0, 1, 1, 2, 0]);
    expect(rows[2]).toMatchObject({ index: 1, siblings: 2 });
  });

  it('keeps a node whose parent is missing at the top instead of losing it', () => {
    const rows = flattenTree([node('o', 'gone', 'Orphan'), node('a', null, 'Plant')]);
    expect(rows.map((r) => r.node.name).sort()).toEqual(['Orphan', 'Plant']);
  });

  it('finds a node and everything under it', () => {
    expect([...subtreeIds(NODES, 'a')].sort()).toEqual(['a', 'b', 'c', 'd']);
    expect([...subtreeIds(NODES, 'x')]).toEqual(['x']);
  });

  it('builds the path and counts machines under a node', () => {
    expect(nodePath(NODES, 'c')).toBe('Plant 1 › Line 3 › Panel A');
    expect(nodePath(NODES, null)).toBe('');
    expect(machinesUnder(NODES, 'a')).toBe(7);
  });

  it('suggests the usual child kind', () => {
    expect(suggestedChildKind(null)).toBe(AssetNodeKind.Area);
    expect(suggestedChildKind(AssetNodeKind.Area)).toBe(AssetNodeKind.Line);
    expect(suggestedChildKind(AssetNodeKind.Line)).toBe(AssetNodeKind.Cell);
    expect(suggestedChildKind(AssetNodeKind.Panel)).toBe(AssetNodeKind.Panel);
  });

  it('reads the API tree into strict shapes with defaults for what is missing', () => {
    const view = toSiteView({
      site: { id: 's', name: 'Pune', machineCount: 2 },
      nodes: [{ id: 'a', name: 'Plant', kind: AssetNodeKind.Area }],
      machines: [{ id: 'm', description: 'Press', make: 'Siemens', model: 'S7-300', nodeId: 'a' }],
    });
    expect(view.city).toBeNull();
    expect(view.nodes[0]).toMatchObject({ parentId: null, sortOrder: 0, machineCount: 0 });
    expect(view.machines[0]).toMatchObject({
      makeModel: 'Siemens S7-300',
      serialNumber: null,
      isRetired: false,
    });
  });
  it('reads a site row with its health roll-up, defaulting to not scored', () => {
    expect(toSiteRow({ id: 's', name: 'Pune' })).toMatchObject({
      averageHealth: null,
      atRiskMachines: 0,
      machineCount: 0,
    });
    expect(
      toSiteRow({ id: 's', name: 'Pune', averageHealth: 62, atRiskMachines: 2 }),
    ).toMatchObject({
      averageHealth: 62,
      atRiskMachines: 2,
    });
  });

  it('reads the summary with a lookup of each machine score and band', () => {
    const view = toSummary({
      machines: 2,
      scored: 1,
      averageHealth: 40,
      atRisk: 1,
      migrationValueInPaise: 1234500,
      amcCoverPercent: 50,
      machinesInAlarm: 1,
      openAlarmTickets: 2,
      machineRows: [{ id: 'm1', score: 40, band: AssetHealthBand.AtRisk }, { id: 'm2' }],
    });
    expect(view).toMatchObject({
      machines: 2,
      averageHealth: 40,
      atRisk: 1,
      good: 0,
      amcCoverPercent: 50,
      machinesInAlarm: 1,
      openAlarmTickets: 2,
    });
    expect(view.byMachine.get('m1')).toEqual({ score: 40, band: AssetHealthBand.AtRisk });
    expect(view.byMachine.get('m2')).toEqual({ score: null, band: null });
    expect(toSummary({}).averageHealth).toBeNull();
  });

  it('turns paise into rupees and names the PDF file safely', () => {
    expect(paiseToRupees(1234500)).toBe(12345);
    expect(pdfFileName('Pune plant / Unit 2')).toBe('site-health-Pune-plant-Unit-2.pdf');
    expect(pdfFileName('  ')).toBe('site-health-site.pdf');
    expect(pdfFileName('पुणे प्लांट')).toContain('पुणे');
  });
});
